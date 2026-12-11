// Fondo de gradientes suaves que se mueven lento para que el vidrio tenga algo que doblar.
// Solo usa radial-gradient y translate (el vidrio no ve filtros ni rotaciones).
export function Backdrop() {
  return (
    <div aria-hidden className="backdrop">
      <span className="blob blob-a" />
      <span className="blob blob-b" />
      <span className="blob blob-c" />
      <span className="blob blob-d" />
    </div>
  )
}
