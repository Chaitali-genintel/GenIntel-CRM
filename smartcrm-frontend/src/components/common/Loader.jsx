function Loader({ text = "Loading..." }) {
 
  return (
 
    <div className="w-full flex items-center justify-center py-10">
 
      <div className="flex items-center gap-3 text-muted">
 
        <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
 
        <span className="text-sm font-medium">
          {text}
</span>
 
      </div>
 
    </div>
  );
}
 
export default Loader;