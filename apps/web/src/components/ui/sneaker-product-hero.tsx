import * as React from "react";
import { useNavigate } from "react-router-dom";
import gsap from "gsap";
import { ArrowRight, Check, Heart, Sparkles } from "lucide-react";
import { XUMI, XUMI_DISCOUNT_PERCENT, XUMI_GALLERY, XUMI_MRP_LABEL, XUMI_PRICE_LABEL } from "@/data/productCatalog";

type Finish = "White" | "Black";

const FINISHES: { name: Finish; swatch: string; image: string; tint: string }[] = [
  { name: "White", swatch: "#f6f4f0", image: "/assets/xumi-white-cutout.png", tint: "#ffc4a6" },
  { name: "Black", swatch: "#25272c", image: "/assets/xumi-black-cutout.png", tint: "#b1a8ff" },
];

/** XUMI product detail hero. The CTA continues into the existing preorder flow. */
export default function SneakerProductHero() {
  const navigate = useNavigate();
  const [finish, setFinish] = React.useState<Finish>("White");
  const [liked, setLiked] = React.useState(false);
  const [added, setAdded] = React.useState(false);
  const [photo, setPhoto] = React.useState<number | null>(null);
  const productRef = React.useRef<HTMLImageElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const finishData = FINISHES.find((item) => item.name === finish)!;

  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const image = productRef.current;
    if (!image) return;
    const tween = gsap.to(image, { y: -8, duration: 2.2, ease: "sine.inOut", repeat: -1, yoyo: true });
    return () => { tween.kill(); };
  }, []);

  const chooseFinish = (next: Finish) => {
    if (next === finish) return;
    setFinish(next);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && productRef.current) {
      gsap.fromTo(productRef.current, { autoAlpha: 0, y: 18, rotate: -2 }, { autoAlpha: 1, y: 0, rotate: 0, duration: 0.55, ease: "power3.out" });
    }
  };

  const addToCart = () => {
    if (added) return;
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
    // XUMI is a preorder product, so continue directly through the existing
    // account, address, and reservation flow rather than creating a fake cart.
    navigate(`/preorder?color=${encodeURIComponent(finish)}`);
  };

  return (
    <section className="xumi-product-hero" aria-label="XUMI product details" style={{ ["--xumi-tint" as string]: finishData.tint }}>
      <style>{`
        .xumi-product-hero{position:relative;isolation:isolate;overflow:hidden;min-height:min(780px,100svh);display:flex;align-items:center;background:#f8f8f7;color:#151515;padding:clamp(32px,6vw,88px) clamp(20px,7vw,112px);font-family:var(--font-body,'Space Grotesk',sans-serif)}
        .xumi-product-hero *{box-sizing:border-box}.xumi-product-hero:before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse at 53% 52%,color-mix(in srgb,var(--xumi-tint) 22%,transparent),transparent 48%)}
        .xumi-product-hero__grid{width:min(1440px,100%);margin:auto;display:grid;grid-template-columns:minmax(220px,.78fr) minmax(300px,1.35fr) minmax(240px,.8fr);align-items:center;gap:clamp(24px,4vw,72px)}
        .xumi-product-hero__eyebrow{font-size:12px;font-weight:700;letter-spacing:.17em;text-transform:uppercase;color:#777;display:flex;align-items:center;gap:8px}
        .xumi-product-hero__title{font-family:var(--font-display,'Outfit',sans-serif);font-size:clamp(48px,7vw,96px);line-height:.92;letter-spacing:-.065em;font-weight:800;margin:20px 0 18px}
        .xumi-product-hero__copy{font-size:15px;line-height:1.7;color:#666;max-width:340px;margin:0}
        .xumi-product-hero__features{display:flex;flex-wrap:wrap;gap:8px;margin-top:26px;max-width:360px}
        .xumi-product-hero__feature{border:1px solid #e3e3e1;border-radius:99px;padding:8px 11px;font-size:11px;font-weight:600;color:#4b4b4b;background:#ffffff91}
        .xumi-product-hero__stage{position:relative;min-height:440px;display:grid;place-items:center;touch-action:pan-y}
        .xumi-product-hero__stage:after{content:"";position:absolute;bottom:12%;left:20%;right:20%;height:30px;border-radius:50%;background:radial-gradient(closest-side,#0002,transparent);filter:blur(9px)}
        .xumi-product-hero__word{position:absolute;top:14%;left:50%;transform:translateX(-50%);font-family:var(--font-display,'Outfit',sans-serif);font-size:clamp(54px,10vw,136px);font-weight:900;letter-spacing:-.08em;line-height:1;color:color-mix(in srgb,var(--xumi-tint) 38%,transparent);white-space:nowrap;user-select:none}
        .xumi-product-hero__image{position:relative;z-index:1;width:min(100%,520px);max-height:460px;aspect-ratio:1;object-fit:contain;filter:drop-shadow(0 26px 25px #00000017);user-select:none;-webkit-user-drag:none}
        .xumi-product-hero__thumbs{position:absolute;z-index:2;bottom:0;left:50%;transform:translateX(-50%);display:flex;gap:8px}
        .xumi-product-hero__thumb{width:44px;height:44px;padding:0;border-radius:12px;border:1px solid #dededb;background:#fff;overflow:hidden;cursor:pointer;transition:transform .2s,border-color .2s}
        .xumi-product-hero__thumb:hover{transform:translateY(-3px)}.xumi-product-hero__thumb[aria-pressed=true]{border:2px solid #1c1c1c}
        .xumi-product-hero__thumb img{width:100%;height:100%;object-fit:cover}
        .xumi-product-hero__buy{border-left:1px solid #e5e5e3;padding-left:clamp(22px,3vw,48px)}
        .xumi-product-hero__tag{font-size:11px;font-weight:700;letter-spacing:.13em;color:#8c5a42;text-transform:uppercase}
        .xumi-product-hero__price{font-family:var(--font-display,'Outfit',sans-serif);font-size:40px;font-weight:750;letter-spacing:-.04em;margin:8px 0 1px}
        .xumi-product-hero__mrp{font-size:13px;color:#898989}.xumi-product-hero__mrp s{margin-right:7px}.xumi-product-hero__sale{font-weight:700;color:#b45334}
        .xumi-product-hero__label{display:block;font-size:11px;letter-spacing:.15em;font-weight:700;color:#777;margin-top:30px;text-transform:uppercase}
        .xumi-product-hero__swatches{display:flex;gap:12px;margin-top:13px}.xumi-product-hero__swatch{width:40px;height:40px;border-radius:50%;background:var(--swatch);border:1px solid #d4d4d2;cursor:pointer;position:relative;transition:transform .2s}.xumi-product-hero__swatch:hover{transform:scale(1.08)}.xumi-product-hero__swatch[aria-pressed=true]:after{content:"";position:absolute;inset:-4px;border:1.5px solid #252525;border-radius:50%}
        .xumi-product-hero__finish{font-size:13px;color:#555;margin-top:10px}
        .xumi-product-hero__cta{width:100%;min-height:54px;margin-top:28px;border:0;border-radius:999px;background:#151515;color:#fff;display:flex;align-items:center;justify-content:center;gap:10px;font:700 14px var(--font-body,'Space Grotesk',sans-serif);cursor:pointer;transition:background .2s,transform .2s}.xumi-product-hero__cta:hover{background:#343434;transform:translateY(-2px)}.xumi-product-hero__cta:active{transform:scale(.98)}
        .xumi-product-hero__like{position:absolute;top:0;right:0;width:38px;height:38px;border:1px solid #e1e1df;background:#fff;border-radius:50%;display:grid;place-items:center;cursor:pointer}.xumi-product-hero__like[aria-pressed=true]{color:#e11d48}.xumi-product-hero__shipping{font-size:11px;color:#777;text-align:center;line-height:1.6;margin-top:14px}
        .xumi-product-hero__gallery{position:fixed;inset:0;z-index:100;background:#121212e8;display:grid;place-items:center;padding:24px}.xumi-product-hero__gallery img{max-width:min(85vw,700px);max-height:78vh;object-fit:contain;border-radius:20px}.xumi-product-hero__gallery-close{position:absolute;top:22px;right:22px;border:1px solid #ffffff66;color:white;background:#222;border-radius:99px;padding:10px 16px;cursor:pointer}
        @media(max-width:900px){.xumi-product-hero{min-height:unset;padding:54px 24px}.xumi-product-hero__grid{grid-template-columns:1fr 1fr;gap:12px 28px}.xumi-product-hero__info{grid-column:1/-1}.xumi-product-hero__stage{grid-column:1;grid-row:2;min-height:360px}.xumi-product-hero__buy{grid-column:2;grid-row:2}.xumi-product-hero__buy{padding-left:22px}}
        @media(max-width:600px){.xumi-product-hero{padding:42px 20px}.xumi-product-hero__grid{display:flex;flex-direction:column;align-items:stretch;gap:18px}.xumi-product-hero__info{order:0}.xumi-product-hero__title{font-size:58px;margin:13px 0}.xumi-product-hero__copy{font-size:14px}.xumi-product-hero__features{margin-top:16px;gap:6px}.xumi-product-hero__feature{padding:7px 9px}.xumi-product-hero__stage{order:1;min-height:min(92vw,380px);margin:0 -10px}.xumi-product-hero__image{width:100%;max-height:350px}.xumi-product-hero__word{top:18%;font-size:22vw}.xumi-product-hero__thumbs{bottom:-4px}.xumi-product-hero__buy{order:2;border:0;border-top:1px solid #e5e5e3;padding:22px 0 0}.xumi-product-hero__label{margin-top:20px}.xumi-product-hero__price{font-size:36px}.xumi-product-hero__like{top:8px;right:0}}
        @media(prefers-reduced-motion:reduce){.xumi-product-hero *{scroll-behavior:auto!important;animation:none!important;transition:none!important}}
      `}</style>
      <div className="xumi-product-hero__grid">
        <div className="xumi-product-hero__info">
          <div className="xumi-product-hero__eyebrow"><Sparkles size={15} /> Your tiny desk partner</div>
          <h1 className="xumi-product-hero__title">Meet<br />XUMI.</h1>
          <p className="xumi-product-hero__copy">{XUMI.description}</p>
          <div className="xumi-product-hero__features">{["40+ expressions", "5 moods", "Focus mode", "Clock + games"].map((feature) => <span className="xumi-product-hero__feature" key={feature}>{feature}</span>)}</div>
        </div>
        <div className="xumi-product-hero__stage" ref={stageRef}>
          <span className="xumi-product-hero__word" aria-hidden="true">{finish}</span>
          <img ref={productRef} className="xumi-product-hero__image" src={finishData.image} alt={`XUMI desk companion in ${finish}`} draggable={false} />
          <div className="xumi-product-hero__thumbs" aria-label="XUMI gallery">
            {XUMI_GALLERY.slice(0, 4).map((src, index) => <button key={src} className="xumi-product-hero__thumb" type="button" aria-label={`View XUMI photo ${index + 1}`} onClick={() => setPhoto(index)}><img src={src} alt="" loading="lazy" /></button>)}
          </div>
        </div>
        <div className="xumi-product-hero__buy">
          <button type="button" className="xumi-product-hero__like" aria-label={liked ? "Remove XUMI from favourites" : "Save XUMI to favourites"} aria-pressed={liked} onClick={() => setLiked((value) => !value)}><Heart size={18} fill={liked ? "currentColor" : "none"} /></button>
          <span className="xumi-product-hero__tag">Launch offer · Pre-order</span>
          <div className="xumi-product-hero__price">{XUMI_PRICE_LABEL}</div>
          <div className="xumi-product-hero__mrp"><s>{XUMI_MRP_LABEL}</s><span className="xumi-product-hero__sale">{XUMI_DISCOUNT_PERCENT}% off</span></div>
          <span className="xumi-product-hero__label">Choose your finish</span>
          <div className="xumi-product-hero__swatches" role="group" aria-label="XUMI color">
            {FINISHES.map((item) => <button key={item.name} type="button" className="xumi-product-hero__swatch" style={{ ["--swatch" as string]: item.swatch }} aria-label={item.name} aria-pressed={finish === item.name} onClick={() => chooseFinish(item.name)} />)}
          </div>
          <div className="xumi-product-hero__finish">{finish} XUMI</div>
          <button type="button" className="xumi-product-hero__cta" onClick={addToCart}>{added ? <><Check size={18} /> Added</> : <>Pre-order XUMI <ArrowRight size={18} /></>}</button>
          <p className="xumi-product-hero__shipping">{XUMI.shipping}<br />No payment today · reserve your launch unit</p>
        </div>
      </div>
      {photo !== null && (
        <div className="xumi-product-hero__gallery" role="dialog" aria-modal="true" aria-label={`XUMI photo ${photo + 1}`} onClick={() => setPhoto(null)}>
          <button type="button" className="xumi-product-hero__gallery-close" onClick={() => setPhoto(null)}>Close photo</button>
          <img src={XUMI_GALLERY[photo]} alt={`XUMI in a real desk setting, photo ${photo + 1}`} onClick={(event) => event.stopPropagation()} />
        </div>
      )}
    </section>
  );
}
