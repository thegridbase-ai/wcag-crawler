import { useEffect, useId, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Globe, ChevronDown, Loader2, ArrowRight, Lock, Keyboard } from 'lucide-react';
import { scanApi } from '../../lib/api';
import { scanStorage } from '../../lib/storage';
import { DEFAULT_SCAN_CONFIG, VIEWPORT_PRESETS, WCAG_LEVELS, WCAG_VERSIONS } from '../../lib/constants';
import type { ScanConfig, WcagLevel, WcagVersion } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { LARGEST_PAGE_LIMIT, pageLimitFor } from '../../lib/tier-policy';
import { buyerPack, policyForView, roleForView } from '../../lib/view-as';
import { scanStartErrorMessage } from '../../lib/scan-start-error';
import { useServerWarmup } from '../../hooks/useServerWarmup';

interface ScanFormProps {
  /** Render the advanced options open on first paint (used by SSR tests). */
  defaultShowAdvanced?: boolean;
}

function Segmented<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: ReadonlyArray<{ value: T; label: string; description: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  const current = options.find(o => o.value === value);
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="caps mb-2">{legend}</legend>
      <div className="segmented w-fit">
        {options.map(option => (
          <label key={option.value}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            <span className="segmented-option">{option.label}</span>
          </label>
        ))}
      </div>
      <p className="hint max-w-[18rem]" aria-live="polite">{current?.description}</p>
    </fieldset>
  );
}

export function ScanForm({ defaultShowAdvanced = false }: ScanFormProps = {}) {
  const navigate = useNavigate();
  const { role: accountRole, viewAs, configured } = useAuth();
  const role = roleForView(accountRole, viewAs);
  const policy = policyForView(accountRole, viewAs);
  const ids = useId();
  const location = useLocation();
  const [url, setUrl] = useState(() => (location.state as { url?: string } | null)?.url ?? '');
  const [isLoading, setIsLoading] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(defaultShowAdvanced);
  const [error, setError] = useState<string | null>(null);
  const warmup = useServerWarmup();

  const [config, setConfig] = useState<Partial<ScanConfig>>({
    maxPages: policy.defaultPages,
    maxDepth: policy.maxDepth,
    concurrency: policy.concurrency,
    delay: DEFAULT_SCAN_CONFIG.delay,
    viewport: DEFAULT_SCAN_CONFIG.viewport,
    excludePatterns: [],
    wcagVersion: DEFAULT_SCAN_CONFIG.wcagVersion,
    wcagLevel: DEFAULT_SCAN_CONFIG.wcagLevel,
    deepChecks: DEFAULT_SCAN_CONFIG.deepChecks,
  });
  const [authEnabled, setAuthEnabled] = useState(false);
  const [authType, setAuthType] = useState<'form' | 'basic'>('form');
  const [authFields, setAuthFields] = useState({ loginUrl: '', username: '', password: '' });

  useEffect(() => {
    setConfig(current => ({
      ...current,
      maxPages: policy.defaultPages,
      maxDepth: policy.maxDepth,
      concurrency: policy.concurrency,
    }));
    if (!policy.allowAuthentication) {
      setAuthEnabled(false);
      setAuthFields({ loginUrl: '', username: '', password: '' });
    }
  }, [policy.allowAuthentication, policy.concurrency, policy.maxDepth, policy.defaultPages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    let target = url.trim();
    if (!target) {
      setError('Enter the address of the site to scan.');
      return;
    }
    if (!/^https?:\/\//i.test(target)) target = `https://${target}`;
    try {
      new URL(target);
    } catch {
      setError('That does not look like a web address. Try https://example.com');
      return;
    }

    setIsLoading(true);
    try {
      const finalConfig = {
        ...config,
        maxPages: pageLimitFor(policy, config.maxPages),
        authentication: policy.allowAuthentication && authEnabled && authFields.username
          ? {
              authType,
              loginUrl: authType === 'basic' ? target : authFields.loginUrl,
              username: authFields.username,
              password: authFields.password,
            }
          : null,
      };
      const result = await scanApi.create(target, finalConfig);
      scanStorage.add({
        id: result.id,
        url: target,
        createdAt: new Date().toISOString(),
        accessToken: result.accessToken,
      });
      navigate(`/scans/${result.id}/progress`);
    } catch (err) {
      setError(scanStartErrorMessage(err, role));
    } finally {
      setIsLoading(false);
    }
  };

  const errorId = `${ids}-error`;
  const pageLimit = pageLimitFor(policy, config.maxPages);
  const isUsualStandard = config.wcagVersion === '2.1' && config.wcagLevel === 'AA';
  const standard = `WCAG ${config.wcagVersion} ${config.wcagLevel}${isUsualStandard ? ', the usual accessibility standard' : ''}`;
  const limitText = pageLimit === null
    ? 'No page limit. A large site can take hours, and every other scan waits until it ends.'
    : `${buyerPack(viewAs) ? 'Your full report covers' : 'Checks'} up to ${pageLimit} ${pageLimit === 1 ? 'page' : 'pages'} against ${standard}.${
        role === 'anonymous' && configured ? ' Sign in to check up to 50.' : ''}`;

  return (
    <form onSubmit={handleSubmit} noValidate className="text-left">
      <div className="flex flex-col gap-4">
        <label htmlFor={`${ids}-url`} className="-mb-2 text-[15px] font-bold">Website address</label>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex h-[52px] min-w-0 items-center rounded-full sm:flex-1 border border-control bg-field px-4 transition-colors hover:border-ink focus-within:border-ink focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
            <Globe className="h-5 w-5 flex-shrink-0 text-foreground-muted" strokeWidth={1.8} aria-hidden="true" />
            <input
              id={`${ids}-url`}
              type="url"
              inputMode="url"
              autoComplete="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://your-site.com"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : `${ids}-limits`}
              className="h-full min-w-0 flex-1 border-none bg-transparent px-3 text-[16px] text-ink placeholder:text-foreground-muted outline-none focus-visible:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="btn btn-accent !h-[52px] !px-6 !text-[16px]"
          >
            {isLoading ? (
              <>
                <Loader2 className="spin h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                {warmup.status === 'ready' ? 'Starting…' : 'Waking scanner…'}
              </>
            ) : (
              <>
                Check my site
                <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>

      <div className="mt-3 min-h-[1.5rem] text-secondary">
        {error ? (
          <p id={errorId} role="alert" className="font-semibold text-urgent">{error}</p>
        ) : warmup.status === 'waking' ? (
          <p className="text-foreground-muted" role="status" aria-live="polite">
            <Loader2 className="spin mr-1 inline h-3 w-3 align-[-1px]" strokeWidth={1.8} aria-hidden="true" />
            The scanner is waking up ({Math.round(warmup.waitedMs / 1000)}s). You can type your address now.
          </p>
        ) : warmup.status === 'down' ? (
          <p className="font-semibold text-urgent" role="status">The scanner is not responding right now. Try again in a minute.</p>
        ) : (
          <p id={`${ids}-limits`} className="text-foreground-muted">{limitText}</p>
        )}
      </div>

      <div className="mt-1">
        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          aria-expanded={showAdvanced}
          aria-controls={`${ids}-advanced`}
          className="btn btn-line btn-sm"
        >
          <ChevronDown className={`h-4 w-4 ${showAdvanced ? 'rotate-180' : ''}`} strokeWidth={1.8} aria-hidden="true" />
          Options
        </button>
      </div>

      {showAdvanced && (
        <div id={`${ids}-advanced`} className="inset mt-4 space-y-6">
          <div className="flex flex-wrap gap-x-8 gap-y-4">
            <Segmented<WcagVersion>
              legend="WCAG version"
              name={`${ids}-version`}
              options={WCAG_VERSIONS}
              value={(config.wcagVersion ?? '2.1') as WcagVersion}
              onChange={(wcagVersion) => setConfig({ ...config, wcagVersion })}
            />
            <Segmented<WcagLevel>
              legend="Level"
              name={`${ids}-level`}
              options={WCAG_LEVELS}
              value={(config.wcagLevel ?? 'AA') as WcagLevel}
              onChange={(wcagLevel) => setConfig({ ...config, wcagLevel })}
            />
            <div className="row w-full items-center">
              <span className="icon-disc"><Keyboard className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" /></span>
              <span className="min-w-0 flex-1">
                <span id={`${ids}-deep-label`} className="row-title block">Keyboard and zoom tests</span>
                <span id={`${ids}-deep-hint`} className="block text-secondary text-foreground-muted">Presses Tab through each page and checks it enlarged. Slower, but finds much more.</span>
              </span>
              <span className="hit-32 self-center">
                <button
                  type="button"
                  role="switch"
                  aria-checked={config.deepChecks !== false}
                  aria-labelledby={`${ids}-deep-label`}
                  aria-describedby={`${ids}-deep-hint`}
                  onClick={() => setConfig({ ...config, deepChecks: config.deepChecks === false })}
                  className="switch"
                />
              </span>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor={`${ids}-pages`} className="label">Pages</label>
                {policy.maxPages !== null && (
                  <output htmlFor={`${ids}-pages`} className="text-meta font-semibold text-ink tabular-nums">
                    {config.maxPages} {config.maxPages === 1 ? 'page' : 'pages'}
                  </output>
                )}
              </div>
              <p id={`${ids}-pages-hint`} className="hint mb-2">
                {policy.maxPages === null
                  ? `How many pages to test, from 1 to ${LARGEST_PAGE_LIMIT}`
                  : `How many pages to test, up to ${policy.maxPages}`}
              </p>
              {policy.maxPages === null ? (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <input
                    id={`${ids}-pages`}
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max={LARGEST_PAGE_LIMIT}
                    disabled={config.maxPages === null}
                    value={config.maxPages ?? ''}
                    aria-describedby={`${ids}-pages-hint`}
                    onChange={(e) => setConfig({ ...config, maxPages: e.target.value === '' ? undefined : Number(e.target.value) })}
                    onBlur={() => setConfig(current => ({ ...current, maxPages: pageLimitFor(policy, current.maxPages) }))}
                    className="input max-w-[110px] disabled:opacity-50"
                  />
                  <label className="flex cursor-pointer items-center gap-1">
                    <span className="hit-32">
                      <input
                        type="checkbox"
                        checked={config.maxPages === null}
                        onChange={(e) => setConfig({ ...config, maxPages: e.target.checked ? null : policy.defaultPages })}
                        className="checkbox"
                      />
                    </span>
                    No limit
                  </label>
                </div>
              ) : (
                <input
                  id={`${ids}-pages`}
                  type="range"
                  min="1"
                  max={policy.maxPages}
                  step="1"
                  value={config.maxPages ?? policy.maxPages}
                  aria-describedby={`${ids}-pages-hint`}
                  aria-valuetext={`${config.maxPages} ${config.maxPages === 1 ? 'page' : 'pages'}`}
                  onChange={(e) => setConfig({ ...config, maxPages: parseInt(e.target.value) })}
                  className="w-full accent-[#121212]"
                />
              )}
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor={`${ids}-depth`} className="label">Link depth</label>
                <output htmlFor={`${ids}-depth`} className="text-meta font-semibold text-ink tabular-nums">
                  {config.maxDepth} {config.maxDepth === 1 ? 'level' : 'levels'}
                </output>
              </div>
              <p id={`${ids}-depth-hint`} className="hint mb-2">
                How many links away from the first page to go, up to {policy.maxDepth}
              </p>
              <input
                id={`${ids}-depth`}
                type="range"
                min="1"
                max={policy.maxDepth}
                value={config.maxDepth}
                aria-describedby={`${ids}-depth-hint`}
                aria-valuetext={`${config.maxDepth} ${config.maxDepth === 1 ? 'level' : 'levels'}`}
                onChange={(e) => setConfig({ ...config, maxDepth: parseInt(e.target.value) })}
                className="w-full accent-[#121212]"
              />
            </div>
          </div>

          <fieldset>
            <legend className="label">Screen size</legend>
            <p className="hint mb-2">The size your pages are opened at</p>
            <div className="flex flex-wrap gap-2">
              {VIEWPORT_PRESETS.map((preset) => {
                const selected = config.viewport?.width === preset.width;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setConfig({ ...config, viewport: { width: preset.width, height: preset.height } })}
                    className="filter-pill"
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {policy.allowAuthentication && (
            <div className="space-y-4 rounded-inset bg-tile p-4">
              <label className="flex cursor-pointer items-center gap-3">
                <span className="hit-32">
                  <input
                    type="checkbox"
                    checked={authEnabled}
                    onChange={(e) => setAuthEnabled(e.target.checked)}
                    className="checkbox"
                  />
                </span>
                <Lock className="h-4 w-4 text-foreground-muted" strokeWidth={1.8} aria-hidden="true" />
                <span>
                  <span className="row-title block">Test pages behind a sign-in</span>
                  <span className="block text-secondary text-foreground-muted">The scanner signs in first with a test account</span>
                </span>
              </label>

              {authEnabled && (
                <div className="space-y-3 pl-7">
                  <fieldset>
                    <legend className="caps mb-2">Sign-in type</legend>
                    <div className="flex gap-2">
                      {(['basic', 'form'] as const).map(type => (
                        <button
                          key={type}
                          type="button"
                          aria-pressed={authType === type}
                          onClick={() => setAuthType(type)}
                          className="filter-pill"
                        >
                          {type === 'basic' ? 'HTTP Basic Auth' : 'Form login'}
                        </button>
                      ))}
                    </div>
                    <p className="mt-1 hint">
                      {authType === 'basic'
                        ? 'For sites where the browser shows its own user name and password prompt'
                        : 'For sites with a sign-in page'}
                    </p>
                  </fieldset>
                  {authType === 'form' && (
                    <div>
                      <label htmlFor={`${ids}-login`} className="label">Sign-in page URL</label>
                      <input
                        id={`${ids}-login`}
                        type="url"
                        value={authFields.loginUrl}
                        onChange={(e) => setAuthFields({ ...authFields, loginUrl: e.target.value })}
                        placeholder="https://example.com/login"
                        className="input"
                      />
                    </div>
                  )}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor={`${ids}-user`} className="label">Test user name</label>
                      <input
                        id={`${ids}-user`}
                        type="text"
                        value={authFields.username}
                        onChange={(e) => setAuthFields({ ...authFields, username: e.target.value })}
                        className="input"
                        autoComplete="off"
                      />
                    </div>
                    <div>
                      <label htmlFor={`${ids}-pass`} className="label">Test user password</label>
                      <input
                        id={`${ids}-pass`}
                        type="password"
                        value={authFields.password}
                        onChange={(e) => setAuthFields({ ...authFields, password: e.target.value })}
                        className="input"
                        autoComplete="new-password"
                      />
                    </div>
                  </div>
                  <p className="hint">
                    Use a test account. Credentials are used for the sign-in only and are not stored.
                  </p>
                </div>
              )}
            </div>
          )}

          <div>
            <label htmlFor={`${ids}-exclude`} className="label">Pages to skip</label>
            <p id={`${ids}-exclude-hint`} className="hint mb-2">One address or pattern per line</p>
            <textarea
              id={`${ids}-exclude`}
              aria-describedby={`${ids}-exclude-hint`}
              value={config.excludePatterns?.join('\n') || ''}
              onChange={(e) => setConfig({
                ...config,
                excludePatterns: e.target.value.split('\n').filter(Boolean),
              })}
              placeholder={'/logout\n/api/*\n*.pdf'}
              className="input h-24"
            />
          </div>
        </div>
      )}
    </form>
  );
}
