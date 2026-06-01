import { ReactNode, useEffect, useRef, useState } from "react";

interface AnimatedOutletProps {
  children: ReactNode;
  transitionKey: string;
  className?: string;
}

export function AnimatedOutlet({ children, transitionKey, className = "" }: AnimatedOutletProps) {
  const [displayChildren, setDisplayChildren] = useState(children);
  const [transitionStage, setTransitionStage] = useState("enter");
  const prevKey = useRef(transitionKey);

  useEffect(() => {
    if (transitionKey !== prevKey.current) {
      // Start exit animation
      setTransitionStage("exit");
      const timeout = setTimeout(() => {
        setDisplayChildren(children);
        setTransitionStage("enter");
        prevKey.current = transitionKey;
      }, 200);
      return () => clearTimeout(timeout);
    } else {
      setDisplayChildren(children);
    }
  }, [transitionKey, children]);

  const getStyles = () => {
    if (transitionStage === "exit") {
      return {
        opacity: 0,
        transform: "translateY(-8px) scale(0.98)",
        transition: "all 0.2s ease-out",
      };
    }
    return {
      opacity: 1,
      transform: "translateY(0) scale(1)",
      transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
    };
  };

  return (
    <div className={className} style={getStyles()}>
      {displayChildren}
    </div>
  );
}

interface StaggerListProps {
  children: ReactNode[];
  className?: string;
  staggerDelay?: number;
}

export function StaggerList({ children, className = "", staggerDelay = 50 }: StaggerListProps) {
  return (
    <div className={className}>
      {children.map((child, index) => (
        <div
          key={index}
          className="animate-listItem"
          style={{
            animationDelay: `${index * staggerDelay}ms`,
            animationFillMode: "both",
          }}
        >
          {child}
        </div>
      ))}
    </div>
  );
}
