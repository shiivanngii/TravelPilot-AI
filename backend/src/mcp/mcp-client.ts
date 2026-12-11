import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { config, ROOT_DIR } from '../config.js';
import { recordMcpLog } from '../database/db.js';

export interface DiscoveredTool {
  name: string;
  title?: string;
  description?: string;
  inputSchema: Record<string, unknown>;
  _meta?: Record<string, unknown>;
}

export interface DiscoveredResource {
  uri: string;
  name: string;
  description?: string;
  mimeType?: string;
}

export interface ToolCallTrace {
  toolName: string;
  arguments: Record<string, unknown>;
  status: 'success' | 'error';
  durationMs: number;
  result: unknown;
  timestamp: string;
}

export class McpClientService {
  private client: Client | null = null;
  private transport: StdioClientTransport | null = null;
  private state: 'disconnected' | 'connecting' | 'connected' | 'error' = 'disconnected';
  private lastError: string | null = null;
  private tools: DiscoveredTool[] = [];
  private resources: DiscoveredResource[] = [];
  private serverInfo: { name: string; version: string } | null = null;

  async connect(): Promise<void> {
    if (this.state === 'connected' && this.client) return;
    this.state = 'connecting';
    this.lastError = null;

    try {
      const transport = new StdioClientTransport({
        command: process.execPath,
        args: [config.mcpServerEntry],
        cwd: ROOT_DIR,
        stderr: 'pipe',
      });

      transport.stderr?.on('data', (chunk: Buffer) => {
        const msg = chunk.toString('utf8').trim();
        if (msg) console.error(`[mcp-server stderr] ${msg}`);
      });

      const client = new Client(
        { name: 'travelpilot-express-host', version: '1.0.0' },
        { capabilities: {} }
      );

      await client.connect(transport);
      const version = client.getServerVersion();
      this.serverInfo = version
        ? { name: version.name, version: version.version }
        : { name: 'travelpilot-mcp-server', version: '1.0.0' };

      const toolsRes = await client.listTools();
      this.tools = (toolsRes.tools ?? []).map((t) => ({
        name: t.name,
        title: t.title,
        description: t.description,
        inputSchema: t.inputSchema as Record<string, unknown>,
        _meta: t._meta as Record<string, unknown> | undefined,
      }));

      const resRes = await client.listResources();
      this.resources = (resRes.resources ?? []).map((r) => ({
        uri: r.uri,
        name: r.name,
        description: r.description,
        mimeType: r.mimeType,
      }));

      this.client = client;
      this.transport = transport;
      this.state = 'connected';
    } catch (err) {
      this.state = 'error';
      this.lastError = err instanceof Error ? err.message : String(err);
      throw err;
    }
  }

  async ensureConnected(): Promise<void> {
    if (this.state !== 'connected' || !this.client) {
      await this.connect();
    }
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      try {
        await this.client.close();
      } catch {
        // ignore close error
      }
    }
    this.client = null;
    this.transport = null;
    this.state = 'disconnected';
  }

  getStatus() {
    return {
      state: this.state,
      transport: 'stdio',
      serverInfo: this.serverInfo,
      lastError: this.lastError,
      toolsCount: this.tools.length,
      resourcesCount: this.resources.length,
    };
  }

  getTools(): DiscoveredTool[] {
    return this.tools;
  }

  getResources(): DiscoveredResource[] {
    return this.resources;
  }

  async readResource(uri: string) {
    await this.ensureConnected();
    return this.client!.readResource({ uri });
  }

  async callTool(
    toolName: string,
    args: Record<string, unknown>,
    ownerId?: string | null
  ): Promise<ToolCallTrace> {
    await this.ensureConnected();

    const allowed = this.tools.some((t) => t.name === toolName);
    if (!allowed) {
      const msg = `Tool "${toolName}" is not in the discovered MCP tool allowlist.`;
      recordMcpLog({
        ownerId,
        toolName,
        argumentsObj: args,
        status: 'error',
        durationMs: 0,
        errorMessage: msg,
      });
      throw new Error(msg);
    }

    const started = Date.now();
    try {
      const response = await this.client!.callTool({
        name: toolName,
        arguments: args,
      });

      const durationMs = Date.now() - started;
      const structured =
        response.structuredContent ??
        (() => {
          const textItem = Array.isArray(response.content)
            ? response.content.find((c: { type: string; text?: string }) => c.type === 'text' && c.text)
            : undefined;
          if (textItem && 'text' in textItem && typeof textItem.text === 'string') {
            try {
              return JSON.parse(textItem.text);
            } catch {
              return { text: textItem.text };
            }
          }
          return response;
        })();

      const isError = Boolean(response.isError);
      recordMcpLog({
        ownerId,
        toolName,
        argumentsObj: args,
        resultObj: structured,
        status: isError ? 'error' : 'success',
        durationMs,
        errorMessage: isError ? JSON.stringify(structured) : null,
      });

      return {
        toolName,
        arguments: args,
        status: isError ? 'error' : 'success',
        durationMs,
        result: structured,
        timestamp: new Date().toISOString(),
      };
    } catch (err) {
      const durationMs = Date.now() - started;
      const msg = err instanceof Error ? err.message : String(err);
      recordMcpLog({
        ownerId,
        toolName,
        argumentsObj: args,
        status: 'error',
        durationMs,
        errorMessage: msg,
      });
      throw err;
    }
  }
}

export const mcpClientService = new McpClientService();
