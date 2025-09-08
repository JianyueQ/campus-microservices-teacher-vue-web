import request from "@/utils/request";

/**
 * 分页查询资源列表
 */
export const getResourceListService = (params) => {
    return request.get('/teacher/resource/list', { params });
}

/**
 * 新增资源
 */
export const addResourceService = (data) => {
    return request.post('/teacher/resource/add', data);
}

/**
 * 修改资源
 */
export const updateResourceService = (data) => {
    return request.put('/teacher/resource/update', data);
}

/**
 * 删除资源
 */
export const deleteResourceService = (id, fileUrls) => {
    return request.delete('/teacher/resource/delete', {
        params: {
            id,
            fileUrls
        }
    });
}

/**
 * 查询课程列表
 */
export const getCourseListService = (params) => {
    return request.get('/teacher/course/courseList', {params});
}
