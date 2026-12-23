import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { RegionNav } from "@/components/RegionNav";
import { buildPageMetadata } from "@/lib/regions";
import halls from "@/data/wedding-halls.json";
import Explorer from "./Explorer";
import "leaflet/dist/leaflet.css";
import "./map.css";

const path = "/wedding-hall/map";
export const metadata = buildPageMetadata({
  path, title: "웨딩홀 맵 | 지역별 식대·대관료·보증 인원 비교 | 웨딩라스트",
  description: "한국소비자원 참가격에 공개된 웨딩홀의 위치와 1인 식대, 대관료, 기본 인원을 지도에서 비교하고 업체별 가격표를 확인하세요.",
  keywords: ["웨딩홀 지도", "웨딩홀 식대", "예식장 대관료", "웨딩홀 가격 비교"],
});
export default function HallPage() {
  return <><SiteHeader/><main className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:px-6">
    <RegionNav activePath={path}/>
    <div><h1 className="text-3xl font-bold tracking-tight text-slate-900">웨딩홀 맵</h1>
    <p className="mt-2 text-slate-600">참가격에서 확인한 예식장 {halls.length}곳의 대표 홀·메뉴를 비교해 보세요.</p></div>
    <Explorer/>
    <div className="space-y-2 text-sm leading-6 text-slate-600">
      <p>출처: <a className="underline" href="https://www.price.go.kr/tprice/portal/board/boardInfoMgr.do?boardTypeCode=0090000140">한국소비자원 참가격 · 중요정보 공개(예식장)</a>의 업체별 가격표. 전체 업체를 포함하지 않으며 실시간 견적이 아닙니다.</p>
      <p>식대는 성인 1인 기준입니다. 대관료와 식대의 최저가가 같은 조건에 적용되지 않을 수 있습니다. 예식일·시간·보증 인원·꽃장식 등 필수 비용을 계약 전에 확인하세요. 위치는 도로명주소 기준으로 실제 입구와 다를 수 있습니다.</p>
    </div>
    <a className="block rounded-2xl bg-rose-600 p-5 text-center font-bold text-white" href="/">웨딩박람회 일정 보기</a>
  </main><SiteFooter/></>;
}
