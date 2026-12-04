import gsap from "gsap";
import type { Object3D } from "three";

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function animateMechanicalPulse(target: Object3D): gsap.core.Timeline {
  const tl = gsap.timeline();
  if (prefersReducedMotion()) {
    return tl;
  }

  tl.to(target.position, {
    y: target.position.y + 0.35,
    duration: 0.28,
    ease: "power3.out",
  })
    .to(
      target.rotation,
      {
        y: target.rotation.y + Math.PI * 0.5,
        duration: 0.55,
        ease: "power3.out",
      },
      "<",
    )
    .to(target.position, {
      y: target.position.y,
      duration: 0.32,
      ease: "power2.inOut",
    });

  return tl;
}
