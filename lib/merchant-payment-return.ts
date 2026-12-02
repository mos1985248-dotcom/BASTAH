// Payment return URL must point to the same trusted platform hostname as the buyer's session.
// Never use arbitrary Host or forwarded headers to construct a gateway redirect.
const productionOrigin="https://bastah-three.vercel.app";
export function merchantReturnUrls(orderId:string,configuredUrl=process.env.NEXT_PUBLIC_APP_URL,environment=process.env.VERCEL_ENV,locale:"ar"|"en"="ar"){
  const origin=environment==="production"?productionOrigin:new URL(configuredUrl??productionOrigin).origin;
  if(!origin.startsWith("https://") && !(environment!=="production" && /^http:\/\/localhost(?::\d+)?$/.test(origin)))throw new Error("Invalid payment return origin");
  const path=(locale==="en"?"/en":"")+"/orders/"+encodeURIComponent(orderId);
  const success=new URL(path,origin);success.searchParams.set("justPaid","1");
  const back=new URL(path,origin);back.searchParams.set("paymentReturn","1");
  return {successUrl:success.toString(),backUrl:back.toString()};
}
