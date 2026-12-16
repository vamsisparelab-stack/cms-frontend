import { CircularProgress, Skeleton } from "@mui/material";

export function TopLoader({ label }: { label: string }) {
  return <div className="top-loader" role="progressbar" aria-label={label} />;
}

export function LoadingScreen({ label }: { label: string }) {
  return (
    <div className="studio-loading" role="status">
      <TopLoader label={label} />
      <div style={{ width: "min(86vw, 360px)" }}>
        <Skeleton variant="rounded" width="55%" height={32} />
        {[1, 2, 3].map(id => (
          <Skeleton key={id} variant="rounded" height={52} sx={{ my: 2 }} />
        ))}
        <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <CircularProgress color="inherit" size={18} /> {label}
        </span>
      </div>
    </div>
  );
}
