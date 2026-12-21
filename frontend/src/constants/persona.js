// AI 친구 6명 (백엔드 페르소나 키와 같음)
export const AI_PERSONAS = [
  { key: 'friend',      name: '친구',   desc: '공감하며 반말로' },
  { key: 'mentor',      name: '선배',   desc: '따뜻한 조언' },
  { key: 'counselor',   name: '상담사', desc: '전문적·존댓말' },
  { key: 'cheerleader', name: '응원단', desc: '무조건 긍정!' },
  { key: 'simsimi',     name: '심심이', desc: '엉뚱하고 위트 있게' },
  { key: 'realist',     name: '현실러', desc: '팩트로 직격' },
];

export const PERSONA_CONFIRM = {
  friend: {
    deleteMsg:  '진짜 지울 거야?',
    confirmBtn: '응, 지울게',
    cancelBtn:  '아 아니야',
  },
  mentor: {
    deleteMsg:  '한번 더 생각해봐. 지우면 못 돌려.',
    confirmBtn: '그래도 지울게',
    cancelBtn:  '생각해볼게',
  },
  counselor: {
    deleteMsg:  '삭제하시겠어요? 되돌릴 수 없어요.',
    confirmBtn: '삭제합니다',
    cancelBtn:  '취소할게요',
  },
  cheerleader: {
    deleteMsg:  '진짜진짜 지울 거야?! 나중에 후회하면 어떡해!',
    confirmBtn: '지운다!!!',
    cancelBtn:  '안 지울래!',
  },
  simsimi: {
    deleteMsg:  '허허... 진짜 지워버릴 거야?',
    confirmBtn: 'ㅇㅇ 지워',
    cancelBtn:  'ㄴㄴ 둬',
  },
  realist: {
    deleteMsg:  '진짜 삭제할 거야? 다신 못 돌려.',
    confirmBtn: '지운다',
    cancelBtn:  '취소',
  },
};
