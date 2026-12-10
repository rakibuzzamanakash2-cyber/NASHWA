export default function Loading() {
  return (
    <div role="status" className="flex-1 flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-[#BA5B55] border-t-transparent rounded-full animate-spin" />
      <span className="sr-only">Loading...</span>
    </div>
  );
}
