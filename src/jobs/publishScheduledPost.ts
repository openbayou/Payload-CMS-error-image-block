import type { TaskHandler } from 'payload';

export const publishScheduledPostHandler: TaskHandler<'publishScheduledPost'> = async ({
  input,
  req,
}) => {
  const { postId } = input;

  try {
    const post = await req.payload.findByID({
      collection: 'post',
      id: postId,
    });

    if (post.post_status === 'schedule') {
      await req.payload.update({
        collection: 'post',
        id: postId,
        data: {
          post_status: 'publish',
          publishedOn: new Date(),
        } as any,
      });

      return {
        output: {
          success: true,
          message: `Post ${postId} published successfully`,
        },
      };
    }

    return {
      output: {
        success: true,
        message: `Post ${postId} is no longer scheduled`,
      },
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error';

    return {
      output: {
        success: false,
        message,
      },
    };
  }
};