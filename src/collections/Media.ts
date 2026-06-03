import type { CollectionConfig, PayloadRequest } from 'payload'
import path from 'path'
import fs from 'fs'
import { NextResponse } from 'next/server'
import { Readable } from 'node:stream'

export const Media: CollectionConfig = {
  slug: 'media',
  admin: {
    group: 'Admin',
  },
  access: {
    read: () => true,
  },
  timestamps: false,
  endpoints: [
    // Handle assets folder structure
    {
      path: '/file/assets/:filename',
      method: 'get',
      handler: async (req: PayloadRequest) => {
        try {
          const { filename } = req.routeParams as { filename: string }
          const filePath = path.join(process.cwd(), 'media', 'assets', filename)

          if (!fs.existsSync(filePath)) {
            return NextResponse.json({ message: 'File not found' }, { status: 404 })
          }

          return serveFile(req, filePath, filename)
        } catch (error) {
          console.error('Error serving asset file:', error)
          return NextResponse.json({ message: 'Error serving file' }, { status: 500 })
        }
      },
    },

    // Handle year/month structure
    {
      path: '/file/:year/:month/:filename',
      method: 'get',
      handler: async (req: PayloadRequest) => {
        try {
          const { year, month, filename } = req.routeParams as {
            year: string
            month: string
            filename: string
          }

          const filePath = path.join(process.cwd(), 'media', year, month, filename)

          if (!fs.existsSync(filePath)) {
            return NextResponse.json({ message: 'File not found' }, { status: 404 })
          }

          return serveFile(req, filePath, filename)
        } catch (error) {
          console.error('Error serving year/month file:', error)
          return NextResponse.json({ message: 'Error serving file' }, { status: 500 })
        }
      },
    },

    // Fallback handler for legacy filename format
    {
      path: '/file/:filename',
      method: 'get',
      handler: async (req: PayloadRequest) => {
        try {
          const { filename } = req.routeParams as { filename: string }

          // Legacy format: YYYY_MM_filename.ext -> media/YYYY/MM/filename.ext
          const matches = filename.match(/^(\d{4})_(\d{2})_(.*)$/)

          if (matches) {
            const [, year, month, actualFilename] = matches
            const newFilePath = path.join(process.cwd(), 'media', year, month, actualFilename)

            if (fs.existsSync(newFilePath)) {
              return serveFile(req, newFilePath, actualFilename)
            }
          }

          // assets/
          const assetsPath = path.join(process.cwd(), 'media', 'assets', filename)
          if (fs.existsSync(assetsPath)) {
            return serveFile(req, assetsPath, filename)
          }

          // original location
          const originalPath = path.join(process.cwd(), 'media', filename)
          if (fs.existsSync(originalPath)) {
            return serveFile(req, originalPath, filename)
          }

          return NextResponse.json({ message: 'File not found' }, { status: 404 })
        } catch (error) {
          console.error('Error serving file:', error)
          return NextResponse.json({ message: 'Error serving file' }, { status: 500 })
        }
      },
    },
  ],

  fields: [
    {
      name: 'alt',
      label: 'Image alt tag',
      type: 'text',
      required: false,
    },
    {
      name: 'description',
      label: 'Image description',
      type: 'textarea',
      required: false,
      admin: { rows: 5 },
    },
    {
      name: 'credit',
      label: 'Image credit',
      type: 'text',
      required: false,
    },
  ],

  hooks: {
    beforeOperation: [
      ({ req, operation }) => {
        try {
          if ((operation === 'create' || operation === 'update') && req.file) {
            let referer = ''
            try {
              if (req.headers?.get) {
                referer = req.headers.get('referer') || ''
              }
            } catch {
              // ignore
            }

            const isFromSites =
              referer.includes('/admin/collections/sites') ||
              req.url?.includes('sites') ||
              req.context?.collection === 'sites'

            const isAudio = req.file.mimetype?.startsWith('audio/')
            const isVideo = req.file.mimetype?.startsWith('video/')

            const cleanName = req.file.name.replace(/[^a-zA-Z0-9.-]/g, '_')

            if (isFromSites || isAudio || isVideo) {
              req.file.name = `assets_${cleanName}`
            } else {
              const now = new Date()
              const year = now.getFullYear()
              const month = String(now.getMonth() + 1).padStart(2, '0')
              req.file.name = `${year}_${month}_${cleanName}`
            }
          }
        } catch (error) {
          console.error('Error in beforeOperation hook:', error)
        }
      },
    ],

    beforeChange: [
      async ({ data, operation }) => {
        try {
          if ((operation === 'create' || operation === 'update') && data.filename) {
            // assets_foo.mp3 -> assets/foo.mp3
            if (data.filename.startsWith('assets_')) {
              const actualFilename = data.filename.replace(/^assets_/, '')
              data.filename = `assets/${actualFilename}`

              if (data.sizes) {
                Object.keys(data.sizes).forEach((sizeKey) => {
                  const size = data.sizes[sizeKey]
                  if (size?.filename && size.filename.startsWith('assets_')) {
                    data.sizes[sizeKey].filename = `assets/${size.filename.replace(/^assets_/, '')}`
                  }
                })
              }
            } else {
              // YYYY_MM_name.ext -> YYYY/MM/name.ext
              const matches = data.filename.match(/^(\d{4})_(\d{2})_(.+)$/)
              if (matches) {
                const year = matches[1]
                const month = matches[2]
                const actualFilename = matches[3]
                data.filename = `${year}/${month}/${actualFilename}`

                if (data.sizes) {
                  Object.keys(data.sizes).forEach((sizeKey) => {
                    const size = data.sizes[sizeKey]
                    if (size?.filename) {
                      const sizeMatches = size.filename.match(/^(\d{4})_(\d{2})_(.+)$/)
                      if (sizeMatches) {
                        data.sizes[sizeKey].filename = `${sizeMatches[1]}/${sizeMatches[2]}/${sizeMatches[3]}`
                      }
                    }
                  })
                }
              }
            }
          }

          return data
        } catch (error) {
          console.error('Error in beforeChange hook:', error)
          return data
        }
      },
    ],

    afterChange: [
      async ({ doc, collection }) => {
        try {
          if (!collection.upload?.staticDir || !doc.filename) return

          const staticDir = path.resolve(process.cwd(), collection.upload.staticDir)

          const moveFile = (dir: string, filename: string): void => {
            try {
              if (filename.startsWith('assets/')) {
                const actualFilename = filename.replace(/^assets\//, '')
                const oldPath = path.resolve(dir, `assets_${actualFilename}`)
                const newFolder = path.resolve(dir, 'assets')
                const newPath = path.resolve(newFolder, actualFilename)

                if (!fs.existsSync(newFolder)) fs.mkdirSync(newFolder, { recursive: true })
                if (fs.existsSync(oldPath) && !fs.existsSync(newPath)) fs.renameSync(oldPath, newPath)
              } else if (filename.includes('/')) {
                const parts = filename.split('/')
                if (parts.length === 3) {
                  const [year, month, actualFilename] = parts
                  const oldPath = path.resolve(dir, `${year}_${month}_${actualFilename}`)
                  const newFolder = path.resolve(dir, year, month)
                  const newPath = path.resolve(newFolder, actualFilename)

                  if (!fs.existsSync(newFolder)) fs.mkdirSync(newFolder, { recursive: true })
                  if (fs.existsSync(oldPath) && !fs.existsSync(newPath)) fs.renameSync(oldPath, newPath)
                }
              }
            } catch (error) {
              console.error('Error moving file:', filename, error)
            }
          }

          moveFile(staticDir, doc.filename)

          if (doc.sizes) {
            Object.keys(doc.sizes).forEach((sizeKey) => {
              const size = doc.sizes[sizeKey]
              if (size?.filename) moveFile(staticDir, size.filename)
            })
          }
        } catch (error) {
          console.error('Error in afterChange hook:', error)
        }
      },
    ],
  },

  upload: {
    staticDir: 'media',
    imageSizes: [
      { name: 'thumbnail', width: 350, height: 233, position: 'centre' },
      { name: 'first-img', width: 1024, height: 683, position: 'centre' },
      { name: 'first-img-media', width: 620, height: 414, position: 'centre' },
      { name: 'xLarge', width: 1536, height: undefined, position: 'centre' },
    ],
  },
}

// ---------- helpers ----------

function getContentType(ext: string): string {
  const contentTypes: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.ogg': 'audio/ogg',
    '.m4a': 'audio/mp4',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.mov': 'video/quicktime',
    '.avi': 'video/x-msvideo',
  }
  return contentTypes[ext] || 'application/octet-stream'
}

function getHeader(req: PayloadRequest, name: string): string | null {
  try {
    return req.headers?.get ? req.headers.get(name) : null
  } catch {
    return null
  }
}

function serveFile(req: PayloadRequest, filePath: string, filenameForType: string): Response {
  const stat = fs.statSync(filePath)
  const fileSize = stat.size
  const ext = path.extname(filenameForType).toLowerCase()
  const contentType = getContentType(ext)

  const range = getHeader(req, 'range')
  const baseHeaders: Record<string, string> = {
    'Content-Type': contentType,
    'Cache-Control': 'public, max-age=31536000',
    'Accept-Ranges': 'bytes',
  }

  // If no Range header, stream whole file
  if (!range) {
    const nodeStream = fs.createReadStream(filePath)
    const webStream = Readable.toWeb(nodeStream) as unknown as ReadableStream
    return new Response(webStream, {
      status: 200,
      headers: {
        ...baseHeaders,
        'Content-Length': String(fileSize),
      },
    })
  }

  // Parse: bytes=start-end
  const match = range.match(/bytes=(\d*)-(\d*)/)
  if (!match) {
    const nodeStream = fs.createReadStream(filePath)
    const webStream = Readable.toWeb(nodeStream) as unknown as ReadableStream
    return new Response(webStream, {
      status: 200,
      headers: {
        ...baseHeaders,
        'Content-Length': String(fileSize),
      },
    })
  }

  let start = match[1] ? parseInt(match[1], 10) : 0
  let end = match[2] ? parseInt(match[2], 10) : fileSize - 1

  // clamp
  if (Number.isNaN(start)) start = 0
  if (Number.isNaN(end)) end = fileSize - 1
  if (start < 0) start = 0
  if (end >= fileSize) end = fileSize - 1

  // invalid range
  if (start > end || start >= fileSize) {
    return new Response(null, {
      status: 416,
      headers: {
        ...baseHeaders,
        'Content-Range': `bytes */${fileSize}`,
      },
    })
  }

  const chunkSize = end - start + 1
  const nodeStream = fs.createReadStream(filePath, { start, end })
  const webStream = Readable.toWeb(nodeStream) as unknown as ReadableStream

  return new Response(webStream, {
    status: 206,
    headers: {
      ...baseHeaders,
      'Content-Length': String(chunkSize),
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
    },
  })
}
