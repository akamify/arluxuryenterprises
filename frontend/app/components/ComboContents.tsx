import { COMBO, comboContents } from "../lib/combo";

export default function ComboContents({ detailed = false }: { detailed?: boolean }) {
  return <div className="ar-contents-grid">
    {comboContents.map((item, index) => <article className="ar-content-card" key={item.name}>
      <span className="ar-item-number">0{index + 1}</span>
      <svg viewBox={item.crop} className="ar-bottle" role="img" aria-label={`${item.name}, ${item.size}, from the supplied combo image`}>
        <defs><clipPath id={`ar-bottle-${index}`}>
          {index === 1
            ? <polygon points="310,385 610,385 610,625 570,625 570,1125 310,1125" />
            : <rect x={item.crop.split(" ")[0]} y={item.crop.split(" ")[1]} width={item.crop.split(" ")[2]} height={item.crop.split(" ")[3]} />}
        </clipPath></defs>
        <image href={COMBO.image} width="1254" height="1254" clipPath={`url(#ar-bottle-${index})`} />
      </svg>
      <h3>{item.name}</h3><span className="ar-size">{item.size}</span>
      <p>{detailed ? item.detail : item.use}</p>
    </article>)}
  </div>;
}
