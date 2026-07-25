"use client";

import React, { Suspense, type ComponentType } from "react";

import { Spinner } from "@/components/foundation/Spinner";

interface LazyWrapperProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function LazyWrapper({ children, fallback }: LazyWrapperProps) {
  return (
    <Suspense 
      fallback={
        fallback || (
          <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center', 
            minHeight: '200px' 
          }}>
            <Spinner size="lg" />
          </div>
        )
      }
    >
      {children}
    </Suspense>
  );
}

export function withLazyLoading<P extends object>(
  Component: ComponentType<P>
): ComponentType<P> {
  return function LazyComponent(props: P) {
    return (
      <LazyWrapper>
        <Component {...props} />
      </LazyWrapper>
    );
  };
}