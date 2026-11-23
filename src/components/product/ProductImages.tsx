"use client";

import { createContext, useContext, useState } from "react";

// Lets the options panel swap the gallery to the photos of the colour a buyer picks.
const ProductImagesContext = createContext<{ images: string[] | null; show: (images: string[] | null) => void }>({ images: null, show: () => {} });

export function ProductImagesProvider({ children }: { children: React.ReactNode }) {
  const [images, show] = useState<string[] | null>(null);
  return <ProductImagesContext.Provider value={{ images, show }}>{children}</ProductImagesContext.Provider>;
}

export const useProductImages = () => useContext(ProductImagesContext);
