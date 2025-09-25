interface UnreadDotProps {
  visible?: boolean;
}

export default function UnreadDot({ visible = true }: UnreadDotProps) {
  if (!visible) return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: -2,
        right: -2,
        width: 8,
        height: 8,
        backgroundColor: '#ef4444',
        borderRadius: '50%',
        border: '1px solid white',
      }}
    />
  );
}