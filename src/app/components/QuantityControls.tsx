// components/QuantityControls.tsx
export function QuantityControls({ quantity, onChange }) {
    return (
      <div className="qty-controls">
        <button onClick={()=>onChange(-1)} disabled={quantity<=0}>−</button>
        <span>{quantity}</span>
        <button onClick={()=>onChange(+1)}>＋</button>
      </div>
    );
  }
  