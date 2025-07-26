// src/api/notice.js
import request from "@/utils/request";

/**
 * 分页查询公告信息
 */
export const getNoticeListService = (params) => {
    return request.get('/admin/announcement', { params });
};

/**
 * 新增公告
 */
export const addNoticeService = (data) => {
    return request.post('/admin/announcement', data);
};

/**
 * 修改公告信息
 */
export const updateNoticeService = (data) => {
    return request.put('/admin/announcement', data);
};

/**
 * 根据ID获取公告信息
 */
export const getNoticeByIdService = (id) => {
    return request.get(`/admin/announcement/${id}`);
};

/**
 * 删除公告（支持批量）
 */
export const deleteNoticeService = (ids) => {
    if (!ids || ids.length === 0) {
        return Promise.reject(new Error('请选择要删除的公告'));
    }
    const idsStr = ids.join(',');
    return request.delete('/admin/announcement', {
        params: {
            ids: idsStr
        }
    });
};
