import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig, type TaskConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import Article from './collections/Post'
import Gallery from './collections/Gallery'
import Episodes from './collections/Episode'
import Sites from './collections/Sites'
import externalAPI from './globals/externalAPI'
import Category from './collections/Category'
import Tags from './collections/Tags'
import Social_media from './collections/Social_media'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Article, Episodes, Gallery, Category, Tags, Users, Media, Sites, Social_media],
  globals: [externalAPI],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: mongooseAdapter({
    url: process.env.DATABASE_URL || '',
  }),
  sharp,
  jobs: {
  tasks: [
    {
      slug: 'publishScheduledPost',

      inputSchema: [
        {
          name: 'postId',
          type: 'text',
          required: true,
        },
      ],

      outputSchema: [
        {
          name: 'success',
          type: 'checkbox',
          required: true,
        },
        {
          name: 'message',
          type: 'text',
          required: true,
        },
      ],

      handler: async ({ req, input }) => {
        const { postId } = input

        console.log(`Processing job for post: ${postId}`)

        try {
          const currentPost = await req.payload.findByID({
            collection: 'post',
            id: postId,
          })

          console.log(
            `Found post ${postId} with status: ${currentPost?.post_status}`
          )

          if (currentPost && currentPost.post_status === 'schedule') {
            if (!currentPost.publishDate) {
              return {
                output: {
                  success: false,
                  message: `Post ${postId} is scheduled but has no publish date`,
                },
              }
            }

            const publishDate = new Date(currentPost.publishDate)
            const now = new Date()

            if (publishDate <= now) {
              await req.payload.update({
                collection: 'post',
                id: postId,
                data: {
                  post_status: 'publish',
                },
              })

              console.log(`Successfully published scheduled post: ${postId}`)
            } else {
              console.log(
                `Post ${postId} publish date (${publishDate.toISOString()}) is still in the future. Skipping publication.`
              )

              if (req.payload.jobs && typeof req.payload.jobs.queue === 'function') {
                try {
                  await req.payload.jobs.queue({
                    task: 'publishScheduledPost',
                    input: { postId },
                    runAt: publishDate,
                  } as any)

                  console.log(
                    `Rescheduled job for post ${postId} to run at ${publishDate.toISOString()}`
                  )
                } catch (jobError) {
                  console.error('Failed to reschedule job:', jobError)
                }
              }

              setTimeout(() => process.exit(0), 1000)

              return {
                output: {
                  success: true,
                  message: `Post ${postId} rescheduled for future publication`,
                },
              }
            }
          } else if (!currentPost) {
            console.log(`Post ${postId} no longer exists, job will be marked as completed`)
            setTimeout(() => process.exit(0), 1000)

            return {
              output: {
                success: true,
                message: `Post ${postId} not found`,
              },
            }
          } else {
            console.log(
              `Post ${postId} is no longer scheduled (current status: ${currentPost.post_status}), job will be marked as completed`
            )
            setTimeout(() => process.exit(0), 1000)

            return {
              output: {
                success: true,
                message: `Post ${postId} no longer scheduled`,
              },
            }
          }

          const remainingJobs =
            await req.payload.db.connection.collection('payload_jobs').countDocuments({
              processingAt: null,
              totalTries: { $lt: 3 },
              $or: [
                { runAt: { $lte: new Date() } },
                { runAt: { $exists: false } },
              ],
            })

          console.log(`Remaining jobs in queue: ${remainingJobs}`)

          if (remainingJobs === 0) {
            console.log('🎉 No more jobs to process, stopping job runner...')
            setTimeout(() => process.exit(0), 1000)
          }

          return {
            output: {
              success: true,
              message: `Post ${postId} processed successfully`,
            },
          }
        } catch (error: any) {
          if (error.status === 404 || error.name === 'NotFound') {
            console.log(`Post ${postId} not found, marking job as completed`)

            const remainingJobs =
              await req.payload.db.connection.collection('payload_jobs').countDocuments({
                processingAt: null,
                totalTries: { $lt: 3 },
              })

            console.log(`Remaining jobs in queue: ${remainingJobs}`)

            if (remainingJobs === 0) {
              console.log('🎉 No more jobs to process, stopping job runner...')
              setTimeout(() => process.exit(0), 1000)
            }

            return {
              output: {
                success: true,
                message: `Post ${postId} not found`,
              },
            }
          }

          console.error(`Failed to publish scheduled post ${postId}:`, error)
          throw error
        }
      },
    } satisfies TaskConfig<'publishScheduledPost'>,
  ],
},
  plugins: [],
})
