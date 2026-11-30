// Request-local performance measurements only; never log buyer, order, payment or credential data.
export function checkoutTiming(route:string){
 const start=performance.now();let last=start;const stages:Record<string,number>={};
 return {mark(name:string){const now=performance.now();stages[name]=Math.max(0,now-last);last=now;},headers(){
  const total=Math.max(0,performance.now()-start);
  if(total>=1500)console.warn("[checkout-timing]",{route,totalMs:Math.round(total),...Object.fromEntries(Object.entries(stages).map(([k,v])=>[k+"Ms",Math.round(v)]))});
  return {"Cache-Control":"private, no-store","Server-Timing":Object.entries({...stages,total}).map(([k,v])=>k+";dur="+v.toFixed(1)).join(", ")};
 }};
}
// Only remove exact cart lines that were checked out and have not changed quantity.
export function purchasedCartFilter(userId:string,storeId:string,items:ReadonlyArray<{productId:string;variantId?:string|null;quantity:number}>){
 return {userId,product:{storeId},OR:items.map(i=>({productId:i.productId,variantId:i.variantId??null,quantity:i.quantity}))};
}
