"use client";
import {useState,useMemo,useRef} from "react";
import dynamic from "next/dynamic";
import halls from "@/data/wedding-halls.json";
const MapView=dynamic(()=>import("./MapView"),{ssr:false,loading:()=> <p className="p-6">지도를 불러오는 중입니다.</p>});
const regions=[...new Set(halls.map(h=>h.region))];
const clean=(s:string)=>s.toLowerCase().replace(/\s/g,"");
const range=(a:number,b:number)=>a.toLocaleString("ko-KR")+(b!==a?"~"+b.toLocaleString("ko-KR"):"");
export default function Explorer(){
 const [region,setRegion]=useState("");
 const [query,setQuery]=useState("");
 const [limit,setLimit]=useState("");
 const [order,setOrder]=useState("date");
 const [selected,pick]=useState<number|null>(null);
 const [reset,refresh]=useState(0);
 const list=useRef<HTMLDivElement>(null);
 const rows=useMemo(()=>halls.filter(h=>(!region||h.region===region)&&(!limit||(h.meal!==null&&h.meal<=Number(limit)))&&
   clean(h.region+h.name+h.address).includes(clean(query))).sort((a,b)=>order==="meal"?(a.meal??Infinity)-(b.meal??Infinity):order==="rent"?(a.rent??Infinity)-(b.rent??Infinity):b.date.localeCompare(a.date)),[region,limit,query,order]);
 const mapped=useMemo(()=>rows.filter((h):h is typeof h & {lat:number;lng:number}=>h.lat!==null&&h.lng!==null),[rows]);
 function clear(){pick(null);list.current?.scrollTo(0,0)}
 function resetAll(){setQuery("");setRegion("");setLimit("");setOrder("date");clear();refresh(x=>x+1)}
 function select(id:number){
   pick(id);
   const item=document.getElementById("hall-"+id);
   if(item&&list.current){
     list.current.scrollTop=item.offsetTop;
     if(window.innerWidth<768)item.scrollIntoView({block:"nearest"});
   }
 }
 return <section className="hall-browser">
  <div className="grid grid-cols-2 gap-2 md:grid-cols-[2fr_1fr_1fr_auto]">
   <input className="col-span-2 md:col-span-1" aria-label="웨딩홀 검색" type="search" placeholder="웨딩홀 이름, 시·군·구, 도로명 검색" value={query} onChange={e=>{setQuery(e.target.value);clear()}}/>
   <select aria-label="지역" value={region} onChange={e=>{setRegion(e.target.value);clear()}}><option value="">전국</option>{regions.map(r=><option key={r}>{r}</option>)}</select>
   <select aria-label="시작 식대 상한" value={limit} onChange={e=>{setLimit(e.target.value);clear()}}><option value="">식대 전체</option>{[5,6,7,8,10,15].map(n=><option key={n} value={n*10000}>{n}만원 이하</option>)}</select>
   <button className="col-span-2 text-sm font-semibold text-rose-700 md:col-span-1 md:px-3" onClick={resetAll}>조건 초기화</button>
  </div>
  <div className="my-3 flex items-center justify-between gap-2 text-sm"><span aria-live="polite"><b className="text-rose-700">{rows.length}곳</b> · 지도 {mapped.length}곳</span>
   <select aria-label="정렬" value={order} onChange={e=>{setOrder(e.target.value);clear()}}><option value="date">공개일 최신순</option><option value="meal">식대 낮은순</option><option value="rent">대관료 낮은순</option></select></div>
  <div className="grid overflow-hidden rounded-2xl border border-rose-100 bg-white shadow-sm md:grid-cols-[370px_1fr]">
   <div className="relative isolate h-[42svh] min-h-72 bg-slate-100 md:order-2 md:h-[610px]">
    <MapView rows={mapped} selected={selected} select={select} reset={reset}/>
    <button className="absolute right-3 top-3 z-[500] rounded-full bg-white px-4 py-2 text-sm font-bold shadow" onClick={()=>{clear();refresh(x=>x+1)}}>전체 보기</button>
   </div>
   <div ref={list} className="relative max-h-[60svh] overflow-auto md:max-h-[610px]">
   {!rows.length&&<div className="p-6">조건에 맞는 웨딩홀이 없습니다. <button className="text-rose-700 underline" onClick={resetAll}>전체 보기</button></div>}
   {rows.map(h=><article id={"hall-"+h.id} key={h.id} className={"border-b border-slate-100 p-4 "+(selected===h.id?"bg-rose-50 ring-2 ring-inset ring-rose-400":"hover:bg-slate-50")}>
    <button className="block w-full text-left" aria-expanded={selected===h.id} onClick={()=>selected===h.id?pick(null):select(h.id)}>
     <span className="block text-lg font-bold tracking-tight">{h.name}</span>
     <span className="mt-1 block text-sm text-slate-600">{h.address}{h.approximate&&" · 지도는 인근 공군호텔 정류장 기준"}</span>
     <span className="mt-3 block font-bold text-rose-700">{h.meal===null||h.high===null?"식대 원문 확인":"1인 "+range(h.meal,h.high)+"원"}</span>
     <span className="mt-1 block text-sm">대관 {h.rent===null||h.top===null?"원문 확인":range(h.rent,h.top)+"만원"} {h.guests&&" · 기본/보증 "+h.guests+"명"}</span>
     <span className="mt-2 block text-sm text-slate-500">{h.date} 공개 · {selected===h.id?"접기":"가격 조건 보기"}</span>
    </button>
    {selected===h.id&&<div className="mt-3 border-t border-rose-200 pt-3 text-sm leading-6"><p>{h.note}</p>
     <div className="mt-3 flex flex-wrap gap-3 font-semibold text-rose-800 underline">
      <a target="_blank" rel="noopener noreferrer" href={"https://www.price.go.kr/tprice/portal/board/boardInfoDetail.do?boardTypeCode=0090000"+h.code+"&boardSeq="+h.id}>참가격 원문</a>
      {h.file&&<a href={"https://www.price.go.kr/tprice/common/file/file_down.do?fileRgtnSeq="+h.file}>가격표 {h.ext.toUpperCase()}</a>}
      <a target="_blank" rel="noopener noreferrer" href={"https://map.naver.com/p/search/"+encodeURIComponent(h.address)}>네이버 지도</a>
     </div></div>}
   </article>)}
   </div>
  </div>
 </section>
}
