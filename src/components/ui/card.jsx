import React from "react";

export const Card = ({ children, className }) => (
  <div className={`bg-white border border-gray-200 rounded-lg p-4 ${className}`}>{children}</div>
);

export const CardHeader = ({ children }) => (
  <div className="mb-2 font-semibold">{children}</div>
);

export const CardTitle = ({ children }) => (
  <h3 className="text-lg font-bold">{children}</h3>
);

export const CardContent = ({ children }) => (
  <div className="mt-2">{children}</div>
);
