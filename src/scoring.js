export const complexities=['O(1)','O(log n)','O(n)','O(n log n)','O(n²)'];
export function compare(a    ,b    ){if(!a||!b)return null;for(const k of ['passed','timeRank','spaceRank','elapsed']){const diff=k==='passed'?b[k]-a[k]:a[k]-b[k];if(diff)return diff<0?'host':'guest';}return 'draw';}
