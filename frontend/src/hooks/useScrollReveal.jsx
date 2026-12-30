import { useEffect, useRef, useState, useCallback } from 'react';

export const useScrollReveal = ({ threshold = 0.1, rootMargin = '0px 0px -40px 0px' } = {}) => {
  const ref = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
    return () => observer.unobserve(el);
  }, [threshold, rootMargin]);

  return { ref, isVisible };
};

export const ScrollReveal = ({
  children,
  className = '',
  variant = 'up',
  delay = 0,
  threshold = 0.1,
  as: Tag = 'div',
  ...rest
}) => {
  const { ref, isVisible } = useScrollReveal({ threshold });

  const baseClass = variant === 'scale' ? 'scroll-reveal-scale' : 'scroll-reveal';

  return (
    <Tag
      ref={ref}
      className={`${baseClass} ${isVisible ? 'is-visible' : ''} ${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      {...rest}
    >
      {children}
    </Tag>
  );
};

export default ScrollReveal;
