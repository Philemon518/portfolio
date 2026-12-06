type Props = { running?: boolean; facing?: 'left' | 'right'; className?: string };

/** Four hand-drawn stride poses: contact, passing, opposite contact, flight. */
export function PixelRunner({ running = false, facing = 'right', className = '' }: Props) {
  return <svg className={`pixel-runner ${running ? 'pixel-runner--running' : ''} ${className}`} data-facing={facing} viewBox="0 0 24 28" preserveAspectRatio="xMidYMax meet" fill="currentColor" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
    <g className="pixel-runner__facing"><g className="pixel-runner__body">
      <path fill="#91734f" d="M10 1h7v2h2v3h-9V5H8V3h2z" />
      <path fill="#f2cfa1" d="M10 5h8v3h2v2h-4v2h-5V9H9V6h1z" />
      <path fill="#17231e" d="M16 5h2v2h-2z" />
      <path d="M10 11h5v2h2v5H8v-5h2z" />
      <path fill="#b5a078" d="M9 17h7v2H9z" />
      <g className="pixel-runner__idle"><path d="M7 12h2v7H7zM16 12h2v7h-2zM9 19h3v6H8v-2h1zM14 19h3v4h3v2h-6z" /></g>
      <g className="pixel-runner__pose pixel-runner__pose-0"><path fill="#a18d69" d="M8 12h2v3H7v3H3v-2h3v-2h2zM9 19h3v2H8v2H5v2H1v-2h3v-3h5z" /><path d="M16 12h2v3h3v2h-5zM13 18h3v2h2v2h2v2h3v2h-6v-3h-2v-2h-2z" /></g>
      <g className="pixel-runner__pose pixel-runner__pose-1"><path fill="#a18d69" d="M8 13h2v4H6v-2h2zM9 19h3v3H8v-2H5v-2h3v1z" /><path d="M16 12h2v5h2v2h-4zM13 18h3v6h4v2h-7z" /></g>
      <g className="pixel-runner__pose pixel-runner__pose-2"><path fill="#a18d69" d="M16 12h2v3h3v2h-5zM13 18h3v2h2v2h2v2h3v2h-6v-3h-2v-2h-2z" /><path d="M8 12h2v3H7v3H3v-2h3v-2h2zM9 19h3v2H8v2H5v2H1v-2h3v-3h5z" /></g>
      <g className="pixel-runner__pose pixel-runner__pose-3"><path fill="#a18d69" d="M16 13h2v4h-4v-2h2zM13 18h3v6h4v2h-7z" /><path d="M8 12h2v5H8v2H6v-4h2zM9 19h3v3H8v-2H5v-2h3v1z" /></g>
      <g className="pixel-runner__jump pixel-runner__jump-a"><path fill="#a18d69" d="M8 12h2v4H6v-3H4v-2h2v1zM9 18h3v3H8v2H4v-2h3v-3z" /><path d="M16 12h2V9h2V6h2v5h-2v4h-4zM13 18h4v2h4v2h-6v-2h-2z" /></g>
      <g className="pixel-runner__jump pixel-runner__jump-b"><path fill="#a18d69" d="M8 12h2v3H7v-2H4v-2h4zM9 18h3v4H7v-2h2z" /><path d="M16 12h2V9h2V7h2v5h-2v3h-4zM13 18h3v4h5v2h-7v-3h-1z" /></g>
    </g></g>
  </svg>;
}
