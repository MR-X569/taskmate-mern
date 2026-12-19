export function BrandLogo({ className = 'h-10 w-auto', centered = false }) {
  return (
    <div className={`flex items-center ${centered ? 'justify-center' : ''}`}>
      <img
        src="/taskmate-logo.png"
        alt="TaskMate"
        className={`${className} object-contain`}
      />
    </div>
  )
}
