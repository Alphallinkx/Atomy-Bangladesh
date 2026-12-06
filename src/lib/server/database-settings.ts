const fields = ["DB_HOST", "DB_PORT", "DB_USER", "DB_PASSWORD", "DB_NAME"];
const loopback = new Set(["localhost", "127.0.0.1", "::1"]);

export function hasDatabaseSettings(env = process.env) {
  return Boolean(env.DATABASE_URL || fields.some((field) => env[field]));
}

export function mysqlSettings(env = process.env) {
  let {
    DB_HOST: host,
    DB_PORT: port,
    DB_USER: user,
    DB_PASSWORD: password,
    DB_NAME: database,
  } = env;

  if (!fields.some((field) => env[field]) && env.DATABASE_URL) {
    try {
      const url = new URL(env.DATABASE_URL);
      if (
        !["mysql:", "mariadb:"].includes(url.protocol) ||
        !/^\/[^/]+$/.test(url.pathname) ||
        url.search ||
        url.hash
      )
        return undefined;
      host = url.hostname.replace(/^\[|\]$/g, "");
      port = url.port;
      user = decodeURIComponent(url.username);
      password = decodeURIComponent(url.password);
      database = decodeURIComponent(url.pathname.slice(1));
    } catch {
      return undefined;
    }
  }

  const portNumber = Number(port || 3306);
  if (
    !host ||
    !user ||
    !database ||
    !/^(?:[a-z0-9.-]+|::1)$/i.test(host) ||
    !Number.isInteger(portNumber) ||
    portNumber < 1 ||
    portNumber > 65535
  )
    return undefined;
  const local = loopback.has(host.toLowerCase());
  if (
    (!password && (!local || env.NODE_ENV === "production")) ||
    (local && env.VERCEL === "1")
  )
    return undefined;
  return {
    host,
    port: portNumber,
    user,
    password: password ?? "",
    database,
    serverPublicKey: local
      ? env.DB_SERVER_PUBLIC_KEY?.replace(/\\n/g, "\n")
      : undefined,
    ssl: local
      ? undefined
      : {
          minVersion: "TLSv1.2" as const,
          rejectUnauthorized: true,
          verifyIdentity: true,
          ca: env.DB_SSL_CA?.replace(/\\n/g, "\n"),
        },
  };
}
