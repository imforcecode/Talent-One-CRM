export function ComingSoon({ title }: { title: string }) {
  return (
    <div>
      <h1 className="text-[24px] font-bold tracking-tight">{title}</h1>
      <div className="mt-5 rounded-2xl border border-dashed border-[#D6D4CE] bg-white p-10 text-center text-[13px] text-[#686661]">
        This page is coming next.
      </div>
    </div>
  )
}
