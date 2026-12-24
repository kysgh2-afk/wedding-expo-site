"use client";
import {useEffect,useRef} from "react";
import L from "leaflet";
import type halls from "@/data/wedding-halls.json";
type Props={rows:((typeof halls)[number]&{lat:number;lng:number})[];selected:number|null;select:(id:number)=>void;reset:number};
export default function MapView({rows,selected,select,reset}:Props){
 const el=useRef<HTMLDivElement>(null);
 const map=useRef<L.Map|null>(null);
 const onSelect=useRef(select);
 useEffect(()=>{onSelect.current=select},[select]);
 useEffect(()=>{
   const m=L.map(el.current!,{scrollWheelZoom:false,minZoom:5,maxZoom:18}).setView([36,127.8],7);
   map.current=m;
   L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(m);
   const observer=new ResizeObserver(()=>m.invalidateSize());
   observer.observe(el.current!);
   return ()=>{observer.disconnect();m.remove();map.current=null};
 },[]);
 useEffect(()=>{
   const m=map.current!;
   const group=L.layerGroup().addTo(m);
   const bounds=(items:typeof rows)=>L.latLngBounds(items.map(h=>L.latLng(h.lat,h.lng)));
   function draw(){
     group.clearLayers();
     const clusters:(typeof rows)[]=[];
     for(const h of rows){
       const point=m.project([h.lat,h.lng]);
       const match=clusters.find(([a])=>m.project([a.lat,a.lng]).distanceTo(point)<66);
       if(match)match.push(h);else clusters.push([h]);
     }
     for(const items of clusters){
       const h=items[0];
       const many=items.length>1;
       const label=many?items.length+"곳":h.meal===null?"원문":h.meal/10000+"만"+(h.meal!==h.high?"~":"");
       const marker=L.marker([h.lat,h.lng],{title:many?label+" 확대":h.name+" · "+label,icon:L.divIcon({className:many?"hall-cluster":"hall-price",html:label,iconSize:many?[48,48]:[68,32]})});
       marker.on("click",()=>{
         if(!many)return onSelect.current(h.id);
         if(m.getZoom()<18)return m.fitBounds(bounds(items),{padding:[46,46],maxZoom:18,animate:false});
         const menu=document.createElement("div");
         for(const item of items){
           const button=document.createElement("button");
           button.className="block py-2 text-left font-bold";
           button.textContent=item.name;
           button.onclick=()=>{m.closePopup();onSelect.current(item.id)};
           menu.append(button);
         }
         L.popup({maxHeight:180}).setLatLng(marker.getLatLng()).setContent(menu).openOn(m);
       });
       group.addLayer(marker);
     }
   }
   if(rows.length)m.fitBounds(bounds(rows),{padding:[45,45],maxZoom:14,animate:false});
   else m.setView([36,127.8],7);
   draw();m.on("zoomend",draw);
   return ()=>{m.off("zoomend",draw);m.removeLayer(group)};
 },[rows,reset]);
 useEffect(()=>{
   const m=map.current!;
   m.closePopup();
   const h=rows.find(r=>r.id===selected);
   if(!h)return;
   m.setView([h.lat,h.lng],16,{animate:false});
   const label=document.createElement("strong");
   label.textContent=h.name+(h.approximate?" · 인근 정류장 기준":"");
   L.popup({offset:[0,-13],closeButton:false}).setLatLng([h.lat,h.lng]).setContent(label).openOn(m);
 },[selected,rows]);
 return <div ref={el} className="h-full w-full" aria-label="웨딩홀 식대 지도"/>;
}
