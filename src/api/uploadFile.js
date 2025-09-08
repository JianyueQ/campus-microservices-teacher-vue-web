import request from "@/utils/request.js";

// 上传文件
export function uploadAvatar(data) {
    return request.post('/common/upload', data,{
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    })
}

/**
 * 上传教学资源文件
 */
export const uploadResourceFileService = (data) => {
    return request.post('/common/uploadResource', data, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    })
}
