"use client";
import {useEffect,useState} from "react";
import {ACADEMY_ROUTE,buildAcademyView} from "./barbsistAcademyCatalog.mjs";
// Carrega somente conteúdo público; fallback visual R7 já está compilado na página.
export function useBarbsistAcademy(){
 const [value,setValue]=useState(null);
 useEffect(()=>{
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),9000);
  fetch(ACADEMY_ROUTE,{method:"GET",credentials:"omit",cache:"no-store",signal:controller.signal,headers:{Accept:"application/json"}})
   .then(async res=>{if(!res.ok)throw Error("ACADEMY_OFFLINE");const envelope=await res.json();
    if(envelope.ok!==true||!["fallback_r7","google_cache","google_stale_cache"].includes(envelope.source)||!(/^[a-f0-9]{64}$/).test(envelope.sha256))throw Error("ACADEMY_INVALID");
    return {...buildAcademyView(envelope.data),sha:envelope.sha256,source:envelope.source};
   }).then(view=>{if(!controller.signal.aborted)setValue(view);}).catch(()=>{}).finally(()=>clearTimeout(timeout));
  return()=>{clearTimeout(timeout);controller.abort();};
 },[]);
 return value;
}
