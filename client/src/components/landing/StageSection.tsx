import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Check, Headphones, MessageSquareText, Sparkle } from "lucide-react";
import type { SceneApi } from "../landing3d/Landing3D";

const Landing3D = lazy(() => import("../landing3d/Landing3D"));

const steps = [
  { label: "Read", progress: 0.28, title: "Read the request", body: "The agent checks the message for signs of frustration or urgency. The original conversation stays attached to the ticket." },
  { label: "Route", progress: 0.51, title: "Identify the issue", body: "Routing rules classify the ticket as a bug, billing question, account issue, feature request or general question. They also decide when to search the web." },
  { label: "Retrieve", progress: 0.72, title: "Find relevant sources", body: "The agent searches your knowledge base for related passages. When it uses web search, it checks the draft’s links against the results it retrieved." },
  { label: "Review", progress: 0.94, title: "Decide who should reply", body: "When evidence is missing, confidence is low or the customer sounds frustrated, a human can review the draft and see what triggered the handoff." },
];

function PaperTicket() {
  return (
    <div className="sd-illustration" aria-hidden="true">
      <div className="sd-orbits" />
      <Sparkle className="sd-flare" fill="currentColor" />
      <Sparkle className="sd-flare small" fill="currentColor" />
      <div className="sd-papers">
        <div className="sd-sheet back"><MessageSquareText /></div>
        <div className="sd-sheet middle"><i /><i /><i /><i /></div>
        <div className="sd-sheet front">
          <div className="sd-stub"><Headphones strokeWidth={1.55} /><span>SUPPORT</span></div>
          <div className="sd-barcode" />
        </div>
        <div className="sd-seal"><Check strokeWidth={3.5} /></div>
      </div>
    </div>
  );
}

type Props = { signedIn: boolean; onPrimary: () => void; onSeeHow: () => void };

export default function StageSection({ signedIn, onPrimary, onSeeHow }: Props) {
  const [selected, setSelected] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const [loadScene, setLoadScene] = useState(false);
  useEffect(() => {
    const target = viewport.current;
    if (!target || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setLoadScene(true);
      observer.disconnect();
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);
  const api = useRef<SceneApi | null>(null);
  const progress = useRef(steps[0].progress);

  return (
    <>
      <section className="sd-intro" aria-labelledby="sd-headline">
        <div className="sd-wrap">
          <div className="sd-intro-copy">
            <p className="sd-eyebrow">AI ticket triage</p>
            <h1 id="sd-headline">Support with<br />a <em>paper trail.</em></h1>
            <p className="sd-summary">Turn customer questions into draft replies. Check the sources, follow each decision and see when a ticket needs a human.</p>
            <div className="sd-actions">
              <button className="sd-btn sd-btn-primary" onClick={onPrimary}>{signedIn ? "Open console" : "Get started"} <ArrowUpRight size={18} /></button>
              <button className="sd-btn sd-btn-ghost" onClick={onSeeHow}>How it works <ArrowDown size={16} /></button>
            </div>
          </div>
          <PaperTicket />
        </div>
      </section>
      <section id="method" className="sd-method" aria-labelledby="sd-method-title">
        <div className="sd-wrap">
          <h2 id="sd-method-title">How a ticket moves</h2>
          <div className="sd-path" role="group" aria-label="Ticket workflow">
            {steps.map((step, index) => (
              <button key={step.label} aria-pressed={selected === index} aria-controls="sd-step" onClick={() => {
                setSelected(index);
                progress.current = step.progress;
                api.current?.setProgress(step.progress);
              }}><span>0{index + 1}</span>{step.label}</button>
            ))}
          </div>
        </div>
        <div className="sd-process">
          <div ref={viewport} className="sd-canvas-wrap" aria-hidden="true">
            {loadScene && <Suspense fallback={null}>
              <Landing3D onReady={(scene) => {
                api.current = scene;
                scene?.setProgress(progress.current);
                setSceneReady(!!scene);
              }} />
            </Suspense>}
            {!sceneReady && <div className="sd-numeral">0{selected + 1}</div>}
          </div>
          <div className="sd-wrap">
            <div id="sd-step" aria-live="polite" aria-atomic="true">
              <h3>{steps[selected].title}</h3>
              <p>{steps[selected].body}</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
