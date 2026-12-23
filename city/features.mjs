// Natural features shared by the terrain and the towns.
export const river={x:300,half:12},lake={x:-350,z:300,rx:43,rz:31};
export const tunnels=[{x:570,z:-730,axis:'z',length:32},{x:-800,z:520,axis:'x',length:30}];
export const terrainSites=[{title:'terrainBridge',x:320,z:87},{title:'terrainLake',x:-350,z:340},{title:'terrainFalls',x:-350,z:259},{title:'terrainTunnelNorth',x:570,z:-750},{title:'terrainTunnelWest',x:-820,z:520},{title:'terrainMountain',x:760,z:-920}].map(p=>({...p,outer:true,travel:true}));
