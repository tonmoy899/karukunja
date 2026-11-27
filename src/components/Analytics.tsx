"use client";
import Script from "next/script";
import { useEffect, useState } from "react";
const KEY = "consent.analytics";
/** GA / Meta Pixel load ONLY after the visitor accepts. Nothing is sent before consent. */
export function Analytics() {
  const [consent, setConsent] = useState<string | null>("pending");
  useEffect(() => { setConsent(localStorage.getItem(KEY)); }, []);
  const ga = process.env.NEXT_PUBLIC_GA_ID, px = process.env.NEXT_PUBLIC_META_PIXEL_ID;
  if (!ga && !px) return null;
  const choose = (v: string) => { localStorage.setItem(KEY, v); setConsent(v); };
  return (<>
    {consent === "yes" && ga && (<><Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
      <Script id="ga" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ga}');`}</Script></>)}
    {consent === "yes" && px && <Script id="px" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${px}');fbq('track','PageView');`}</Script>}
    {consent === null && (<div role="dialog" aria-label="Cookies" className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-xl items-center justify-between gap-4 rounded-xl bg-ink p-4 text-sm text-porcelain">
      <span>We use analytics cookies to improve the store.</span>
      <span className="flex gap-2"><button className="underline" onClick={() => choose("no")}>Decline</button><button className="btn bg-brass !py-2 text-ink" onClick={() => choose("yes")}>Accept</button></span></div>)}
  </>);
}
