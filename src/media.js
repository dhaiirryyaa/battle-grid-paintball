import { GALLERY_ITEMS } from './data/venueData.js';

const clips = [
  ['rush','Break from cover','0:03'],
  ['cover','Holding the line','0:27'],
  ['field','Inside the arena','0:31'],
  ['flank','On the flank','0:35'],
  ['reset','Between rounds','0:07',true],
  ['squad','Squad roll call','0:02',true],
].map(([id,title,stat,wide])=>({id,title,stat,wide,category:'Videos',video:'/videos/'+id+'.mp4',imageUrl:'/videos/'+id+'.jpg'}));
const gearUp = {
  id: 'gear-up', title: 'Gear Up', stat: '0:11', category: 'Gear',
  video: '/videos/gear-up.mp4', imageUrl: '/videos/gear-up.jpg',
};
export const originalMedia=[...clips,gearUp,...GALLERY_ITEMS].map(item=>({...item,id:(item.video?'clip-':'photo-')+item.id}));
export const categories=['Arena','Action','Gear','Squads'];
export const defaultBackgrounds={
  lobby:{video:'/videos/lobby-field.mp4',imageUrl:'/videos/lobby-field.jpg'},
  banner:{video:'/videos/reset.mp4',imageUrl:'/videos/reset.jpg'}
};
export const fileTypes={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','video/mp4':'mp4'};
export const maxBytes=type=>(type==='video/mp4'?60:10)*1024*1024;
export function galleryItems(library={},venue='rr'){
  const {items=[],removed=[]}=library;
  const originals=venue==='rr'?originalMedia:[];
  return [...items,...originals.filter(item=>!removed.includes(item.id))];
}
