export function roofVisible(room,p,previous=true){
  if(p.airborne||p.floor!==1||p.vehicle)return true;
  const margin=previous?-.06:.10;
  return !(Math.abs(p.x-room.x)<room.width/2+margin&&Math.abs(p.z-room.z)<room.depth/2+margin);
}

export function visibleFloor(level,floor,inside,next=null){if(!inside)return level!==0;if(level===0)return floor<=1||next===0;return level<=Math.max(floor,next??floor);}
