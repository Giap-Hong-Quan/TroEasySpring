# Runtime stage (JAR được build bởi CI hoặc mvn package trước khi docker build)
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

RUN addgroup -S appgroup && adduser -S appuser -G appgroup
COPY target/*.jar app.jar
RUN chown appuser:appgroup app.jar

USER appuser
EXPOSE 8000
ENTRYPOINT ["java", "-Dfile.encoding=UTF-8", "-Xmx512m", "-jar", "app.jar"]
