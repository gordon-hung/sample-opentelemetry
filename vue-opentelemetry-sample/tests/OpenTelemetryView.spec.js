import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { trace } from '@opentelemetry/api'
import axios from 'axios'
import elementPlus from 'element-plus'
import OpenTelemetryView from '@/views/OpenTelemetryView.vue'

vi.mock('axios', () => ({ default: { get: vi.fn() } }))

const traceId = '0af7651916cd43dd8448eb211c80319c'
const spanId = 'b7ad6b7169203331'
const forecast = { date: '2026-12-31', temperatureC: 20, temperatureF: 67, summary: 'Mild' }

describe('OpenTelemetryView', () => {
  let span

  beforeEach(() => {
    axios.get.mockReset()
    span = {
      spanContext: () => ({ traceId, spanId, traceFlags: 1 }),
      setAttribute: vi.fn(),
      recordException: vi.fn(),
      setStatus: vi.fn(),
      end: vi.fn()
    }
    vi.spyOn(trace, 'getTracer').mockReturnValue({ startSpan: () => span })
  })

  const mountView = async () => {
    const wrapper = mount(OpenTelemetryView, { global: { plugins: [elementPlus] } })
    await flushPromises()
    return wrapper
  }

  it('sends the trace context and the correlation id with the request', async () => {
    axios.get.mockResolvedValue({ data: [], headers: {} })

    await mountView()

    const [url, { headers }] = axios.get.mock.calls[0]
    expect(axios.get).toHaveBeenCalledOnce()
    expect(url).toBe('https://localhost:7266/api/weatherforecast')
    expect(headers.traceparent).toBe(`00-${traceId}-${spanId}-01`)
    expect(headers['X-Correlation-Id']).toMatch(/^[0-9a-f-]{36}$/)
    expect(span.setAttribute).toHaveBeenCalledWith('X-Correlation-Id', headers['X-Correlation-Id'])
  })

  it('shows the forecast and the headers of a successful request', async () => {
    axios.get.mockResolvedValue({ data: [forecast], headers: { 'x-trace-id': traceId } })

    const wrapper = await mountView()

    expect(wrapper.vm.tableData).toEqual([forecast])
    expect(wrapper.vm.requestHeadersTableData.map(x => x.key)).toEqual(['X-Correlation-Id', 'traceparent'])
    expect(wrapper.vm.responseHeadersTableData).toEqual([{ key: 'x-trace-id', value: traceId }])
    expect(wrapper.findAll('h2').map(x => x.text())).toEqual(['請求 Headers：', '回應 Headers：', 'API 回應資料：'])
    expect(wrapper.text()).toContain('Mild')
    expect(wrapper.text()).not.toContain('出現錯誤')
    expect(span.end).toHaveBeenCalledOnce()
    expect(span.recordException).not.toHaveBeenCalled()
  })

  it('shows the error and records it on the span when the request fails', async () => {
    const error = new Error('Network Error')
    axios.get.mockRejectedValue(error)

    const wrapper = await mountView()

    expect(wrapper.text()).toContain('出現錯誤：Network Error')
    expect(wrapper.findAll('h2')).toHaveLength(0)
    expect(span.recordException).toHaveBeenCalledWith(error)
    expect(span.setStatus).toHaveBeenCalledWith({ message: 'Network Error' })
    expect(span.end).toHaveBeenCalledOnce()
  })

  it('shows the loading message only while the request is running', async () => {
    let respond
    axios.get.mockReturnValue(new Promise(resolve => { respond = resolve }))

    const wrapper = await mountView()
    expect(wrapper.text()).toContain('正在加載...')

    respond({ data: [forecast], headers: {} })
    await flushPromises()
    expect(wrapper.text()).not.toContain('正在加載...')
  })

  it('clears the error and loads again when the button is clicked', async () => {
    axios.get.mockRejectedValueOnce(new Error('Network Error'))
    axios.get.mockResolvedValueOnce({ data: [forecast], headers: {} })
    const wrapper = await mountView()

    await wrapper.get('button').trigger('click')
    await flushPromises()

    expect(axios.get).toHaveBeenCalledTimes(2)
    expect(wrapper.text()).not.toContain('出現錯誤')
    expect(wrapper.text()).toContain('Mild')
  })
})
