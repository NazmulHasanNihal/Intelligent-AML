import { NextRequest, NextResponse } from 'next/server';
import { canExecuteAction, canApproveCase, canRevealPii } from './session';

const READ_ONLY_ROLES = new Set(['AUDITOR', 'MODEL_AUDITOR', 'READ_ONLY_EXEC']);

/**
 * Extracts caller role from request headers (`x-aml-role` or `x-officer-role`)
 * and verifies authorization for sensitive compliance mutations.
 */
export function resolveCallerRole(req: NextRequest | Request, fallbackRole?: string): string | null {
  const hdr =
    req.headers.get('x-aml-role') ||
    req.headers.get('x-officer-role') ||
    fallbackRole ||
    null;
  return hdr ? hdr.trim().toUpperCase() : null;
}

export function enforceServerRbac(
  req: NextRequest | Request,
  action: string,
  explicitRole?: string
): NextResponse | null {
  const role = resolveCallerRole(req, explicitRole);

  // If no explicit header or role was passed in unit/E2E demo harness and strict enforcement isn't set,
  // still reject if explicit role is unauthorized; otherwise verify explicit role capability cleanly.
  if (!role) {
    if (process.env.AML_STRICT_SERVER_AUTH === 'true') {
      return NextResponse.json(
        { error: 'UNAUTHORIZED', message: 'Missing x-aml-role authorization header.' },
        { status: 401 }
      );
    }
    return null;
  }

  if (READ_ONLY_ROLES.has(role) && action !== 'READ' && action !== 'SR11_7_READ') {
    return NextResponse.json(
      {
        error: 'FORBIDDEN',
        message: `Access Denied: Read-only role '${role}' is prohibited from executing '${action}'.`,
      },
      { status: 403 }
    );
  }

  if (action === 'RATIFY_CASE_4EYES' && !canApproveCase(role)) {
    return NextResponse.json(
      {
        error: 'FORBIDDEN',
        message: `Access Denied: Role '${role}' lacks Supervisor/MLRO dual-approval authority.`,
      },
      { status: 403 }
    );
  }

  if (action === 'PII_REVEAL' && !canRevealPii(role)) {
    return NextResponse.json(
      {
        error: 'FORBIDDEN',
        message: `Access Denied: Role '${role}' cannot unmask sensitive customer PII.`,
      },
      { status: 403 }
    );
  }

  if (!canExecuteAction(role, action) && action !== 'READ') {
    return NextResponse.json(
      {
        error: 'FORBIDDEN',
        message: `Access Denied: Role '${role}' is not permitted to perform '${action}'.`,
      },
      { status: 403 }
    );
  }

  return null;
}
