export const DRAGON_KEY='garden-dragon-gate-v1';
export const dragonUnlocked=storage=>{try{return JSON.parse(storage.getItem(DRAGON_KEY)||'[]').includes('dragon')}catch{return false}};
export function unlockDragon(storage){try{storage.setItem(DRAGON_KEY,JSON.stringify(['dragon']));return true}catch{return false}}
