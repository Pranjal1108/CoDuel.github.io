import { env } from 'cloudflare:workers';
import { GET as readRoom, POST as updateRoom } from '../../../src/api.js';

export function GET(request: Request) {
  return readRoom(request, env);
}

export function POST(request: Request) {
  return updateRoom(request, env);
}
