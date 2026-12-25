import React, { useState, useRef, useEffect } from 'react';
import { Terminal, Send, CornerDownLeft, Sparkles } from 'lucide-react';

interface TerminalLine {
  id: string;
  type: 'input' | 'output' | 'error' | 'success';
  text: string;
}

export const InteractiveTerminal: React.FC = () => {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<TerminalLine[]>([
    { id: '1', type: 'output', text: 'CyberNove Kernel v4.19-hardened (tty1) [INIT SUCCESS]' },
    { id: '2', type: 'output', text: 'Type "help" to list available telemetry commands or "challenges" to probe arena.' },
  ]);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  const handleCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = input.trim();
    if (!cmd) return;

    const newLines: TerminalLine[] = [
      ...history,
      { id: Date.now().toString(), type: 'input', text: `$ ${cmd}` }
    ];

    const lower = cmd.toLowerCase();

    if (lower === 'help') {
      newLines.push({
        id: (Date.now() + 1).toString(),
        type: 'output',
        text: 'COMMANDS:\n  help         - Show this command reference\n  whoami       - Display current session identity\n  status       - Probe infrastructure operational state\n  cat flag.txt - Query encrypted root flag buffer\n  challenges   - Probe available target categories\n  clear        - Flush terminal buffer'
      });
    } else if (lower === 'whoami') {
      newLines.push({
        id: (Date.now() + 1).toString(),
        type: 'output',
        text: 'agent@cybernove-guest [UNVERIFIED OPERATIVE] -> Register to acquire cryptographic token.'
      });
    } else if (lower === 'status') {
      newLines.push({
        id: (Date.now() + 1).toString(),
        type: 'success',
        text: '[OK] Grid online. 11 targets active. SHA-256 flag verification armed. Rate limiter: ENFORCED.'
      });
    } else if (lower === 'cat flag.txt' || lower === 'flag') {
      newLines.push({
        id: (Date.now() + 1).toString(),
        type: 'error',
        text: 'ACCESS DENIED: Flag payload encrypted with AES-256-GCM. Capture targets to extract decryption key!'
      });
    } else if (lower === 'challenges') {
      newLines.push({
        id: (Date.now() + 1).toString(),
        type: 'output',
        text: 'ARENA VECTORS: Web Exploitation, Cryptography, Digital Forensics, Reverse Eng, Binary Pwn, OSINT, Stego, Misc, Secure Coding.'
      });
    } else if (lower === 'clear') {
      setHistory([]);
      setInput('');
      return;
    } else {
      newLines.push({
        id: (Date.now() + 1).toString(),
        type: 'error',
        text: `zsh: command not recognized: "${cmd}". Type "help" for reference.`
      });
    }

    setHistory(newLines);
    setInput('');
  };

  return (
    <div className="w-full rounded-2xl bg-[#090E1B] border border-[#1E293B] shadow-2xl overflow-hidden font-mono text-xs flex flex-col h-80">
      {/* Terminal Title Bar */}
      <div className="bg-[#0F172A] px-4 py-2.5 border-b border-[#1E293B] flex items-center justify-between select-none">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <span className="w-3 h-3 rounded-full bg-red-500/80 inline-block"></span>
            <span className="w-3 h-3 rounded-full bg-yellow-500/80 inline-block"></span>
            <span className="w-3 h-3 rounded-full bg-green-500/80 inline-block"></span>
          </div>
          <span className="text-slate-400 text-[11px] ml-2 flex items-center gap-1.5 font-bold">
            <Terminal className="w-3.5 h-3.5 text-[#00FF88]" />
            cybernove-guest@console:~
          </span>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-slate-400">
          <span className="text-[#00F0FF]">// LIVE SHELL</span>
        </div>
      </div>

      {/* Terminal Output Area */}
      <div className="flex-1 p-4 overflow-y-auto space-y-2 select-text">
        {history.map((line) => (
          <div
            key={line.id}
            className={`whitespace-pre-wrap leading-relaxed ${
              line.type === 'input'
                ? 'text-[#00F0FF] font-semibold'
                : line.type === 'error'
                ? 'text-red-400'
                : line.type === 'success'
                ? 'text-[#00FF88]'
                : 'text-slate-300'
            }`}
          >
            {line.text}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Terminal Input */}
      <form onSubmit={handleCommand} className="border-t border-[#1E293B] bg-[#0A1020] px-4 py-2.5 flex items-center gap-2">
        <span className="text-[#00FF88] font-bold select-none">&gt;</span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Enter command (e.g. 'help', 'status', 'challenges')..."
          className="flex-1 bg-transparent text-white outline-none placeholder-slate-600 font-mono text-xs"
        />
        <button type="submit" className="text-slate-400 hover:text-[#00FF88] transition-colors">
          <CornerDownLeft className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
