// The agricultural day begins at 08:00. The first farm day is March 1 of year one.
export const DAY=3600000
export const YEAR=365
export const seasons=['春','夏','秋','冬']
export const months=[31,28,31,30,31,30,31,31,30,31,30,31]
export const weathers={
 sun:['晴','当季作物额外增产 5 个百分点'],
 rain:['雨','浇水后生长提速 5%，云纹锦鲤更活跃'],
 wind:['风','浇水后生长提速 15%，青团鲀更活跃'],
 cloud:['多云','工坊新开工的配方耗时减少 20%'],
 snow:['雪','浇水后生长放慢 8%，最长仍为 60 分钟']
}
export const festivals=[
 ['雏菊野餐会',0,6],['河灯夜游会',20,3],['丰收大集',2,6],['初雪赠礼节',12,2]
]
const seasonEnds=[92,184,275,365]
const skies=['sun','wind','cloud','rain','snow']
// A day has the same forecast when seen in the almanac, loaded again or skipped offline.
function weather(day,season){
 if(day<=4)return ['sun','wind','rain','cloud'][day-1]
 let z=Math.imul(day,0x9e3779b1)
 z=Math.imul(z^(z>>>16),0x85ebca6b)
 const p=((z^(z>>>13))>>>0)%100
 const limits=[[34,55,75,100],[46,56,73,100],[41,68,88,100],[30,47,70,70]][season]
 for(let i=0;i<limits.length;i++)if(p<limits[i])return skies[i]
 return 'snow'
}
export function dateOf(day){
 const index=(day-1)%YEAR,annual=day-1+59
 const year=Math.floor(annual/YEAR)+1,season=seasonEnds.findIndex(n=>index<n)
 let date=annual%YEAR+1,month=1
 while(date>months[month-1]){date-=months[month-1];month++}
 const sky=weather(day,season)
 return {year,month,day:date,season,sky,seasonLeft:seasonEnds[season]-index,
  festivalKey:'cycle_'+(Math.floor((day-1)/YEAR)*4+season)}
}
export function calendar(s){
 const min=(480+Math.floor(s.elapsed/2500))%1440,hh=Math.floor(min/60)
 return {...dateOf(s.day),night:hh>=20||hh<5,hour:String(hh).padStart(2,'0')+':'+String(min%60).padStart(2,'0')}
}
export function inSeason(crop,season){
 return crop.season===season||crop.secondSeason===season
}
export function cropClimate(crop,day){
 const {season,sky}=dateOf(day),local=inSeason(crop,season)
 const percent=local?(sky==='sun'?15:10):-18
 return {local,percent,factor:1+percent/100}
}
