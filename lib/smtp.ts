import net from 'node:net';
import tls from 'node:tls';

interface EmailPayload {
  to: string;
  subject: string;
  text: string;
}

interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  fromEmail: string;
  secure: boolean;
}

type MailSocket = net.Socket | tls.TLSSocket;

function getSmtpConfig(): SmtpConfig {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT ?? '465');
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const fromEmail = (process.env.SMTP_FROM_EMAIL ?? process.env.SMTP_USER)?.trim();
  const secure = (process.env.SMTP_SECURE ?? 'true').toLowerCase() === 'true';

  if (!host || !user || !pass || !fromEmail || !Number.isFinite(port)) {
    throw new Error(
      'SMTP is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and SMTP_FROM_EMAIL.'
    );
  }

  return { host, port, user, pass, fromEmail, secure };
}

function createSecureConnection(config: SmtpConfig): Promise<tls.TLSSocket> {
  return new Promise((resolve, reject) => {
    const socket = tls.connect(
      {
        host: config.host,
        port: config.port,
        servername: config.host,
      },
      () => resolve(socket)
    );

    socket.setTimeout(15000, () => {
      socket.destroy(new Error(`SMTP connection timeout: ${config.host}:${config.port}`));
    });

    socket.once('error', reject);
  });
}

function createPlainConnection(config: SmtpConfig): Promise<net.Socket> {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection(
      {
        host: config.host,
        port: config.port,
      },
      () => resolve(socket)
    );

    socket.setTimeout(15000, () => {
      socket.destroy(new Error(`SMTP connection timeout: ${config.host}:${config.port}`));
    });

    socket.once('error', reject);
  });
}

function hasCompleteResponse(buffer: string): boolean {
  const lines = buffer.split(/\r?\n/).filter(Boolean);
  if (lines.length === 0) return false;
  return /^\d{3} /.test(lines[lines.length - 1]);
}

function readResponse(socket: MailSocket): Promise<{ code: number; message: string }> {
  return new Promise((resolve, reject) => {
    let buffer = '';

    const cleanup = () => {
      socket.off('data', handleData);
      socket.off('error', handleError);
      socket.off('close', handleClose);
      socket.off('timeout', handleTimeout);
    };

    const handleData = (chunk: Buffer) => {
      buffer += chunk.toString('utf8');
      if (!hasCompleteResponse(buffer)) return;

      cleanup();
      const lines = buffer.split(/\r?\n/).filter(Boolean);
      const lastLine = lines[lines.length - 1];
      resolve({
        code: Number(lastLine.slice(0, 3)),
        message: lines.join('\n'),
      });
    };

    const handleError = (error: Error) => {
      cleanup();
      reject(error);
    };

    const handleClose = () => {
      cleanup();
      reject(new Error('SMTP connection closed unexpectedly.'));
    };

    const handleTimeout = () => {
      cleanup();
      reject(new Error('SMTP command timed out.'));
    };

    socket.on('data', handleData);
    socket.once('error', handleError);
    socket.once('close', handleClose);
    socket.once('timeout', handleTimeout);
  });
}

async function sendCommand(
  socket: MailSocket,
  command: string,
  expectedCodes: number[]
): Promise<{ code: number; message: string }> {
  socket.write(`${command}\r\n`);
  const response = await readResponse(socket);

  if (!expectedCodes.includes(response.code)) {
    throw new Error(`SMTP command failed (${command}): ${response.message}`);
  }

  return response;
}

function formatMessage(config: SmtpConfig, payload: EmailPayload): string {
  const body = payload.text
    .replace(/\r?\n/g, '\r\n')
    .split('\r\n')
    .map((line) => (line.startsWith('.') ? `.${line}` : line))
    .join('\r\n');

  return [
    `From: BizIntel AI <${config.fromEmail}>`,
    `To: ${payload.to}`,
    `Subject: ${payload.subject}`,
    `Date: ${new Date().toUTCString()}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    '',
    body,
    '.',
  ].join('\r\n');
}

async function upgradeToTls(socket: net.Socket, config: SmtpConfig): Promise<tls.TLSSocket> {
  return new Promise((resolve, reject) => {
    const secureSocket = tls.connect(
      {
        socket,
        servername: config.host,
      },
      () => resolve(secureSocket)
    );

    secureSocket.setTimeout(15000, () => {
      secureSocket.destroy(new Error(`SMTP TLS upgrade timeout: ${config.host}:${config.port}`));
    });

    secureSocket.once('error', reject);
  });
}

async function authenticateAndSend(
  socket: MailSocket,
  config: SmtpConfig,
  payload: EmailPayload
) {
  await sendCommand(socket, 'AUTH LOGIN', [334]);
  await sendCommand(socket, Buffer.from(config.user).toString('base64'), [334]);
  await sendCommand(socket, Buffer.from(config.pass).toString('base64'), [235]);
  await sendCommand(socket, `MAIL FROM:<${config.fromEmail}>`, [250]);
  await sendCommand(socket, `RCPT TO:<${payload.to}>`, [250, 251]);
  await sendCommand(socket, 'DATA', [354]);

  socket.write(`${formatMessage(config, payload)}\r\n`);
  const dataResponse = await readResponse(socket);
  if (dataResponse.code !== 250) {
    throw new Error(`SMTP DATA failed: ${dataResponse.message}`);
  }

  await sendCommand(socket, 'QUIT', [221]);
}

export async function sendEmail(payload: EmailPayload): Promise<void> {
  const config = getSmtpConfig();

  if (config.secure) {
    const socket = await createSecureConnection(config);

    try {
      const greeting = await readResponse(socket);
      if (greeting.code !== 220) {
        throw new Error(`SMTP greeting failed: ${greeting.message}`);
      }

      await sendCommand(socket, 'EHLO localhost', [250]);
      await authenticateAndSend(socket, config, payload);
    } finally {
      socket.end();
    }

    return;
  }

  const socket = await createPlainConnection(config);

  try {
    const greeting = await readResponse(socket);
    if (greeting.code !== 220) {
      throw new Error(`SMTP greeting failed: ${greeting.message}`);
    }

    await sendCommand(socket, 'EHLO localhost', [250]);
    await sendCommand(socket, 'STARTTLS', [220]);

    const secureSocket = await upgradeToTls(socket, config);

    try {
      await sendCommand(secureSocket, 'EHLO localhost', [250]);
      await authenticateAndSend(secureSocket, config, payload);
    } finally {
      secureSocket.end();
    }
  } finally {
    socket.end();
  }
}
