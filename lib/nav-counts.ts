"use client";
import {api} from "./api-client";
export type NavCounts={cartCount:number;favCount:number};
const empty={cartCount:0,favCount:0};
const event="bastah:nav-counts-invalidated";
let version=0;
let snapshot:{userId:string;value:NavCounts;at:number;version:number}|null=null;
let flight:{userId:string;version:number;promise:Promise<NavCounts>}|null=null;
export function invalidateNavCounts(){version++;snapshot=null;if(typeof window!=="undefined")window.dispatchEvent(new Event(event));}
export function subscribeNavCounts(cb:()=>void){window.addEventListener(event,cb);return()=>window.removeEventListener(event,cb);}
export function clearNavCounts(){version++;snapshot=null;flight=null;}
export function loadNavCounts(userId:string):Promise<NavCounts>{
 if(!userId)return Promise.resolve(empty);
 if(snapshot?.userId===userId&&snapshot.version===version&&Date.now()-snapshot.at<10000)return Promise.resolve(snapshot.value);
 if(flight?.userId===userId&&flight.version===version)return flight.promise;
 const v=version;
 const promise=api.get<NavCounts>("/api/cart/counts").then(value=>{if(v===version)snapshot={userId,value,at:Date.now(),version:v};return value;});
 const pending={userId,version:v,promise};flight=pending;
 void promise.finally(()=>{if(flight===pending)flight=null;}).catch(()=>{});
 return promise;
}
