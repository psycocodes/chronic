// The row of little squares that picks a colour or a background, in the keepsake and in a room's pictures.
export function Swatches({ label, names, value, onChange, look }) {
  return <fieldset className="studio-set"><legend>{label}: {names[value]}</legend>
    <div>{Object.entries(names).map(([id, name]) => <button key={id} type="button" className="studio-swatch" aria-pressed={value === id} aria-label={name} title={name} style={look(id)} onClick={() => onChange(id)} />)}</div></fieldset>;
}
export const clothLook = (id) => ({
  gingham: { background: 'linear-gradient(90deg, #f0418f80 50%, #0000 0) 0 0 / 14px 14px, linear-gradient(#f0418f80 50%, #fff5f8 0) 0 0 / 14px 14px' }, checker: { background: 'repeating-conic-gradient(#2a2730 0 25%, #fffdf4 0 50%) 0 0 / 22px 22px' },
  cream: { background: '#f6efe0' }, pink: { background: '#ffc4dc' }, sky: { background: '#a9d6f5' }, lilac: { background: '#cdb7f2' }, mint: { background: '#bdeed9' }, yellow: { background: '#ffd640' }, black: { background: '#2a2730' },
}[id] ?? { backgroundImage: `url(/assets/keepsake/kit/fabric-${id}.webp)`, backgroundSize: '90px' });
