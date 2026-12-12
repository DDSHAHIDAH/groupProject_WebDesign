FROM nginx:alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY index.html /usr/share/nginx/html/index.html
COPY admin/ /usr/share/nginx/html/admin/
COPY customer/ /usr/share/nginx/html/customer/
COPY data/ /usr/share/nginx/html/data/
COPY images/ /usr/share/nginx/html/images/
COPY media/ /usr/share/nginx/html/media/
COPY shared/ /usr/share/nginx/html/shared/

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
