// Display translations only: never change city values sent to the existing APIs.
const cities:Record<string,string>={"الرياض":"Riyadh","جدة":"Jeddah","مكة":"Makkah","مكة المكرمة":"Makkah","المدينة":"Madinah","المدينة المنورة":"Madinah","ينبع":"Yanbu","ينبع الصناعية":"Yanbu Industrial City","الدمام":"Dammam","الخبر":"Al Khobar","الجبيل":"Jubail","بريدة":"Buraidah","عنيزة":"Unaizah","القصيم":"Al Qassim","جازان":"Jazan","جيزان":"Jazan","أبها":"Abha","تبوك":"Tabuk","حائل":"Hail","الطائف":"Taif","نجران":"Najran","الأحساء":"Al Ahsa","الهفوف":"Al Hofuf","خميس مشيط":"Khamis Mushait"};
const categories:Record<string,string>={dates:"Saudi dates",honey:"Honey","oud-perfumes":"Oud & perfumes","abayas-accessories":"Abayas & accessories","home-decor":"Home décor","natural-products":"Natural products",kitchen:"Kitchen & food"};
export function displayCity(city:string|null|undefined){return city?cities[city.trim()]||city:"";}
export function displayName(item:{nameAr:string;nameEn?:string|null}){return item.nameEn?.trim()||item.nameAr;}
export function displayCategory(item:{slug:string;nameAr:string;nameEn?:string|null}){return item.nameEn?.trim()||categories[item.slug]||item.nameAr;}
export const sar=(value:number)=>new Intl.NumberFormat("en-SA",{style:"currency",currency:"SAR",currencyDisplay:"code"}).format(value);
