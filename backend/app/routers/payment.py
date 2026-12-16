import uuid
from ..core.timeutil import iso_utc
from datetime import datetime, timedelta
import requests
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import List, Optional

from ..core.config import settings
from ..core.database import get_db
from ..models.payment import Payment
from ..models.user import User
from ..routers.auth import get_current_user
from ..services.quota import FREE_LIMITS, get_quota_status

router = APIRouter()

TEST_CHARGES_PER_DAY = 3

PACKAGES = [
    {"id": "credits_5",  "credits": 5,  "amount": 1500, "label": "5 크레딧"},
    {"id": "credits_10", "credits": 10, "amount": 2900, "label": "10 크레딧"},
    {"id": "credits_30", "credits": 30, "amount": 7900, "label": "30 크레딧"},
]

class VerifyPaymentRequest(BaseModel):
    imp_uid: str
    merchant_uid: str
    package_id: str

class GrantCreditsRequest(BaseModel):
    user_id: int
    credits: int

def _get_portone_token() -> Optional[str]:
    """PortOne REST API 접근 토큰을 발급받아 반환. 실패 시 None"""
    try:
        resp = requests.post(
            "https://api.iamport.kr/users/getToken",
            json={
                "imp_key": settings.PORTONE_IMP_KEY,
                "imp_secret": settings.PORTONE_IMP_SECRET,
            },
            timeout=5,
        )
        return resp.json()["response"]["access_token"]
    except Exception:
        return None

def _verify_imp_uid(imp_uid: str, expected_amount: int) -> bool:
    """PortOne 서버에서 결제 정보를 조회해 금액이 일치하는지 검증"""
    token = _get_portone_token()
    if not token:
        return False
    try:
        resp = requests.get(
            f"https://api.iamport.kr/payments/{imp_uid}",
            headers={"Authorization": token},
            timeout=5,
        )
        data = resp.json().get("response", {})

        return data.get("status") == "paid" and data.get("amount") == expected_amount
    except Exception:
        return False

@router.get("/packages")
def get_packages():
    """크레딧 패키지 목록 반환. 로그인 불필요"""
    return {"packages": PACKAGES}

@router.get("/quota")
def get_my_quota(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """이번 달 기능별 무료 사용량 (소비하지 않음). 상담 · 크레딧 화면에서 남은 횟수 표시용"""
    return {"quota": [get_quota_status(db, current_user.id, f) for f in FREE_LIMITS]}

@router.post("/verify")
def verify_payment(
    body: VerifyPaymentRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    결제 검증 후 크레딧 지급.
    PortOne 키가 설정되어 있으면 실제 검증, 없으면 테스트 모드(크레딧만 지급).
    """

    package = next((p for p in PACKAGES if p["id"] == body.package_id), None)
    if not package:
        raise HTTPException(status_code=400, detail="유효하지 않은 패키지입니다")

    existing = db.query(Payment).filter(Payment.imp_uid == body.imp_uid).first()
    if existing:
        raise HTTPException(status_code=409, detail="이미 처리된 결제입니다")

    portone_configured = bool(
        settings.PORTONE_IMP_KEY and settings.PORTONE_IMP_SECRET
        and settings.PORTONE_IMP_KEY != "your_imp_key_here"
    )

    if portone_configured:

        if not _verify_imp_uid(body.imp_uid, package["amount"]):
            raise HTTPException(status_code=400, detail="결제 검증에 실패했습니다")
        status = "paid"
    else:
        # 테스트 모드(PortOne 키 없음)는 실제 결제 확인 없이 크레딧을 주므로
        # 데모 체험용으로 하루 TEST_CHARGES_PER_DAY번까지만 허용한다 (무한 충전 방지)
        since = datetime.utcnow() - timedelta(days=1)
        used = (
            db.query(Payment)
            .filter(Payment.user_id == current_user.id, Payment.status == "test", Payment.created_at >= since)
            .count()
        )
        if used >= TEST_CHARGES_PER_DAY:
            raise HTTPException(
                status_code=429,
                detail=f"테스트 결제는 하루 {TEST_CHARGES_PER_DAY}번까지 가능합니다",
            )
        status = "test"

    payment = Payment(
        user_id=current_user.id,
        imp_uid=body.imp_uid,
        merchant_uid=body.merchant_uid,
        amount=package["amount"],
        credits=package["credits"],
        status=status,
    )
    db.add(payment)

    current_user.credits += package["credits"]
    db.commit()

    return {
        "success": True,
        "credits_granted": package["credits"],
        "total_credits": current_user.credits,
        "status": status,
    }

@router.get("/history")
def get_payment_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """내 결제 내역 조회. 최신순"""
    payments = (
        db.query(Payment)
        .filter(Payment.user_id == current_user.id)
        .order_by(Payment.created_at.desc())
        .all()
    )
    return {
        "payments": [
            {
                "id": p.id,
                "imp_uid": p.imp_uid,
                "amount": p.amount,
                "credits": p.credits,
                "status": p.status,
                "created_at": iso_utc(p.created_at),
            }
            for p in payments
        ]
    }
