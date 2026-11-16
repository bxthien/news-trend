'use client';

import React from 'react';
import { AntdRegistry as NextAntdRegistry } from '@ant-design/nextjs-registry';

const AntdRegistry = ({ children }: { children: React.ReactNode }) => {
  return <NextAntdRegistry>{children}</NextAntdRegistry>;
};

export default AntdRegistry;
export { AntdRegistry };
