import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { context, propagation, ROOT_CONTEXT, trace } from '@opentelemetry/api'
import axios from 'axios'

const otlp = vi.hoisted(() => ({ options: [], spans: [] }))

vi.mock('axios', () => ({ default: { get: vi.fn() } }))
vi.mock('@opentelemetry/exporter-trace-otlp-http', () => ({
  OTLPTraceExporter: class {
    constructor(options) { otlp.options.push(options) }
    export(spans, done) {
      otlp.spans.push(...spans)
      done({ code: 0 })
    }
    forceFlush() { return Promise.resolve() }
    shutdown() { return Promise.resolve() }
  }
}))

describe('main', () => {
  let router

  beforeAll(async () => {
    vi.spyOn(console, 'dir').mockImplementation(() => {})
    axios.get.mockResolvedValue({ data: [], headers: {} })
    document.body.innerHTML = '<div id="app"></div>'
    await import('@/main')
    router = (await import('@/router')).default
    await router.isReady()
    await flushPromises()
  })

  afterAll(() => {
    trace.disable()
    context.disable()
    propagation.disable()
  })

  it('mounts the app on the OpenTelemetry page', () => {
    expect(document.querySelector('#app nav').textContent).toContain('About')
    expect(document.querySelector('#app h1').textContent).toBe('OpenTelemetry Page')
  })

  it('exports the spans of the page to the collector', async () => {
    await vi.waitFor(() => expect(otlp.spans.map(x => x.name)).toContain('OpenTelemetryView.vue'))

    const span = otlp.spans.find(x => x.name === 'OpenTelemetryView.vue')
    expect(otlp.options).toEqual([{ url: 'http://localhost:4318/v1/traces' }])
    expect(span.resource.attributes['service.name']).toBe('opentelemetry-sample-web')
  })

  it('propagates the trace with B3 headers', () => {
    const span = trace.getTracer('test').startSpan('request')
    const carrier = {}

    propagation.inject(trace.setSpan(ROOT_CONTEXT, span), carrier)
    span.end()

    expect(carrier.b3).toContain(span.spanContext().traceId)
  })

  it('opens the about page', async () => {
    await router.push('/about')
    await flushPromises()

    expect(document.querySelector('#app .about h1').textContent).toBe('This is an about page')
  })
})
