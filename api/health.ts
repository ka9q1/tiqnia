interface ServerlessRes {
  status: (code: number) => ServerlessRes;
  json: (payload: unknown) => void;
}

export default function handler(_req: unknown, res: ServerlessRes) {
  res.status(200).json({ ok: true });
}
