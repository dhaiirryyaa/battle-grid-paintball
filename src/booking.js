import { PACKAGES, TIME_SLOTS, EXTRA_AMMO_ADDON } from './data/venueData.js';

export const minimum = {standard:4, birthday:8, corporate:12};
export const initialRates = {
  ...Object.fromEntries(PACKAGES.map(p => [p.id, p.pricePerPlayer])),
  ammo: EXTRA_AMMO_ADDON.price
};
export const statuses = ['Pending','Confirmed','Cancelled'];

export function localDate(now = new Date()) {
  return new Date(now.getTime() + 330 * 60000).toISOString().slice(0,10);
}

export function slotTime(date, time) {
  const [hour, minutes, period] = time.split(/[: ]/);
  return Date.parse(date+'T'+String(+hour%12+(period==='PM'?12:0)).padStart(2,'0')+':'+minutes+':00+05:30');
}

export function checkRequest(data, now = new Date()) {
  const {name,phone,date,slot,packageId,occasion,squadSize,extraAmmoPacks,notes}=data;
  const venue=venues[data.venue==='ec'?'ec':'rr'];
  if (squadSize>venue.capacity) return venue.name+' accepts up to '+venue.capacity+' players per booking.';
  if (typeof name!=='string'||!name.trim()||name.length>100 ||
      typeof phone!=='string'||phone.length>24||! /^(?:\+?91)?[0-9]{10}$/.test(phone.replace(/[ ()-]/g,'')) ||
      typeof notes!=='string'||notes.length>800) return 'Enter your name, a 10-digit phone number and up to 800 characters of notes.';
  if (typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date ||
      !TIME_SLOTS.some(s=>s.time===slot)||slotTime(date,slot)<=now.getTime()) return 'Select a future date and time in Bengaluru.';
  if ((typeof packageId!=='string'||!Object.hasOwn(data.venue==='ec'?profieldPackages:defaultPackages,packageId))||typeof occasion!=='string'||!Object.hasOwn(minimum,occasion)||
      !Number.isInteger(squadSize)||squadSize<minimum[occasion] ||
      !Number.isInteger(extraAmmoPacks)||extraAmmoPacks<0||extraAmmoPacks>4) return 'Check package, group size and extra ammo.';
}

export const venues = {
  rr: {capacity:12, name:'RR Nagar', description:'Fully enclosed tactical arena'},
  ec: {
    capacity:20, name:'Electronic City', description:'Profield · 12,000 sq ft open-air paintball field',
    address:'RJJW+99M, Neeladri Road, opposite Sainik Nagar, Electronic City Phase I, Bengaluru, Karnataka 560105',
    googleMapsUrl:'https://maps.app.goo.gl/2m2xHZ5UNtN12h9L6?g_st=awb'
  }
};
export const defaultPackages = Object.fromEntries(PACKAGES.map(({id,name,pellets,duration})=>[id,{name,pellets,duration}]));
export const profieldPackages = {
  basic:{name:'Basic',pellets:50,rounds:3},
  advance:{name:'Advance',pellets:100,rounds:5},
  combat:{name:'Combat',pellets:150,rounds:7},
  pro:{name:'Pro',pellets:200,rounds:9}
};
const flatRate=price=>({standard:price,birthday:price,corporate:price});
export const profieldRates={
  basic:flatRate(599),advance:flatRate(799),combat:flatRate(999),pro:flatRate(1199),ammo:initialRates.ammo
};
export const saleRate=(rate,mode)=>rate.sale?.[mode]??rate[mode];
export const effectiveRates=rate=>Object.fromEntries(Object.keys(minimum).map(mode=>[mode,saleRate(rate,mode)]));
export const couponDiscount = (total,percent)=>Math.min(total-1,Math.round(total*percent/100));
export const validDay = day => typeof day==='string' && /^\d{4}-\d{2}-\d{2}$/.test(day) &&
  Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0,10)===day;
