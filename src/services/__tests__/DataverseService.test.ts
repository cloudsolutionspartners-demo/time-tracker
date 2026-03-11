import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { DataverseService } from '../DataverseService'
import { TABLES } from '../../config/dataverse'

const ORIGIN = 'https://test.crm.dynamics.com'
const BASE_URL = `${ORIGIN}/api/data/v9.2/`

function makeFetchResponse(body: unknown, status = 200, statusText = 'OK') {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText,
    json: vi.fn().mockResolvedValue(body),
  }
}

describe('DataverseService — generic request helpers', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
    vi.stubGlobal('location', { origin: ORIGIN })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('get() calls fetch with correct URL and OData headers', async () => {
    const mockFetch = vi.fn().mockResolvedValue(makeFetchResponse({ value: [] }))
    vi.stubGlobal('fetch', mockFetch)

    await DataverseService.get('some/path')

    expect(mockFetch).toHaveBeenCalledWith(
      `${BASE_URL}some/path`,
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({
          Accept: 'application/json',
          'Content-Type': 'application/json; charset=utf-8',
          'OData-MaxVersion': '4.0',
          'OData-Version': '4.0',
        }),
      }),
    )
  })

  it('post() sends POST with JSON-stringified body and correct headers', async () => {
    const mockFetch = vi.fn().mockResolvedValue(makeFetchResponse({ id: '123' }))
    vi.stubGlobal('fetch', mockFetch)

    const body = { name: 'Test Project' }
    await DataverseService.post('cr_tt_projects', body)

    expect(mockFetch).toHaveBeenCalledWith(
      `${BASE_URL}cr_tt_projects`,
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(body),
        headers: expect.objectContaining({
          Accept: 'application/json',
          'Content-Type': 'application/json; charset=utf-8',
          'OData-MaxVersion': '4.0',
          'OData-Version': '4.0',
        }),
      }),
    )
  })

  it('patch() sends PATCH with body and includes If-Match: * header', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, status: 204, statusText: 'No Content', json: vi.fn() })
    vi.stubGlobal('fetch', mockFetch)

    const body = { name: 'Updated' }
    await DataverseService.patch('cr_tt_projects(some-id)', body)

    expect(mockFetch).toHaveBeenCalledWith(
      `${BASE_URL}cr_tt_projects(some-id)`,
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify(body),
        headers: expect.objectContaining({
          'If-Match': '*',
        }),
      }),
    )
  })

  it('delete() sends DELETE request', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, status: 204, statusText: 'No Content', json: vi.fn() })
    vi.stubGlobal('fetch', mockFetch)

    await DataverseService.delete('cr_tt_projects(some-id)')

    expect(mockFetch).toHaveBeenCalledWith(
      `${BASE_URL}cr_tt_projects(some-id)`,
      expect.objectContaining({
        method: 'DELETE',
      }),
    )
  })

  it('non-ok response throws Error with status code and statusText', async () => {
    const mockFetch = vi.fn().mockResolvedValue(makeFetchResponse(null, 404, 'Not Found'))
    vi.stubGlobal('fetch', mockFetch)

    await expect(DataverseService.get('some/missing')).rejects.toThrow('404 Not Found')
  })

  it('204 response returns undefined', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, status: 204, statusText: 'No Content', json: vi.fn() })
    vi.stubGlobal('fetch', mockFetch)

    const result = await DataverseService.patch('cr_tt_projects(id)', {})
    expect(result).toBeUndefined()
  })
})

describe('DataverseService — table-specific methods', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
    vi.stubGlobal('location', { origin: ORIGIN })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('getProjects() calls get with the correct table name from config', async () => {
    const mockFetch = vi.fn().mockResolvedValue(makeFetchResponse({ value: [] }))
    vi.stubGlobal('fetch', mockFetch)

    await DataverseService.getProjects()

    const calledUrl: string = mockFetch.mock.calls[0][0]
    expect(calledUrl).toContain(TABLES.projects)
  })

  it('createProject() calls post with correct table name and mapped column names', async () => {
    const mockFetch = vi.fn().mockResolvedValue(makeFetchResponse({ id: 'new-id' }))
    vi.stubGlobal('fetch', mockFetch)

    await DataverseService.createProject({
      name: 'My Project',
      description: 'Desc',
      isBillable: true,
      isArchived: false,
    })

    const calledUrl: string = mockFetch.mock.calls[0][0]
    const calledBody = JSON.parse(mockFetch.mock.calls[0][1].body)

    expect(calledUrl).toContain(TABLES.projects)
    // Body should use prefixed column names, not friendly names
    expect(calledBody).not.toHaveProperty('name')
    expect(calledBody).not.toHaveProperty('isBillable')
  })

  it('whoAmI() calls get with WhoAmI path', async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      makeFetchResponse({ UserId: 'uid', BusinessUnitId: 'buid', OrganizationId: 'oid' }),
    )
    vi.stubGlobal('fetch', mockFetch)

    await DataverseService.whoAmI()

    const calledUrl: string = mockFetch.mock.calls[0][0]
    expect(calledUrl).toContain('WhoAmI')
  })

  it('getCurrentUserWithRoles() calls get with systemusers path including $select and $expand', async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      makeFetchResponse({
        fullname: 'Test User',
        internalemailaddress: 'test@example.com',
        systemuserroles_association: [],
      }),
    )
    vi.stubGlobal('fetch', mockFetch)

    await DataverseService.getCurrentUserWithRoles('user-123')

    const calledUrl: string = mockFetch.mock.calls[0][0]
    expect(calledUrl).toContain('systemusers')
    expect(calledUrl).toContain('user-123')
    expect(calledUrl).toContain('$select')
    expect(calledUrl).toContain('$expand')
  })
})
